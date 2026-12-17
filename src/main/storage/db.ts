import { DatabaseSync } from 'node:sqlite'
import type { AcademyItem, AcademyKind } from '@shared/license'
import { sanitizeDrillItems } from '@shared/drill'
import { isAnswerLang, isDefenseMode } from '@shared/modes'
import type {
  AnswerEvent,
  DefenseMode,
  Drill,
  DrillItem,
  KnowledgeDoc,
  Lang,
  MaterialKind,
  Profile,
  QuestionEvent,
  ResumableSession,
  SessionSummary,
  Source,
  TranscriptSegment,
  Workspace
} from '@shared/types'
import type { Chunk } from '../context/retrieval'

/** A course material as the context budget needs it: the whole text, not only its chunks. */
export interface Material {
  id: string
  name: string
  kind: MaterialKind
  lang: string
  body: string
  lines: number
  tokens: number
}

export interface NewMaterial {
  id: string
  profileId: string
  name: string
  kind: MaterialKind
  lang: string
  body: string
  lines: number
  tokens: number
}

export interface NewChunk {
  id: string
  section: string
  text: string
  startLine?: number
  endLine?: number
}

const MIGRATIONS: string[] = [
  `CREATE TABLE sessions(id TEXT PRIMARY KEY, started_at INTEGER NOT NULL, ended_at INTEGER, status TEXT NOT NULL,
     profile_id TEXT, mode TEXT, title TEXT);
   CREATE TABLE transcript_segments(id TEXT PRIMARY KEY, session_id TEXT NOT NULL, source TEXT NOT NULL,
     start_ms INTEGER, end_ms INTEGER, text TEXT NOT NULL, lang TEXT);
   CREATE INDEX ix_seg_session ON transcript_segments(session_id, start_ms);
   CREATE TABLE questions(id TEXT NOT NULL, revision INTEGER NOT NULL, session_id TEXT NOT NULL, source TEXT, text TEXT,
     kind TEXT, status TEXT, trigger TEXT, start_ms INTEGER, end_ms INTEGER, supersedes TEXT, created_at INTEGER,
     PRIMARY KEY(id, revision));
   CREATE INDEX ix_q_session ON questions(session_id);
   CREATE TABLE answers(id TEXT PRIMARY KEY, session_id TEXT NOT NULL, question_id TEXT, revision INTEGER, kind TEXT,
     provider TEXT, model TEXT, preset TEXT, text TEXT, status TEXT, first_token_ms INTEGER, latency_ms INTEGER,
     input_tokens INTEGER, output_tokens INTEGER, cost_usd REAL, created_at INTEGER);
   CREATE INDEX ix_a_session ON answers(session_id);
   CREATE INDEX ix_a_question ON answers(question_id);
   CREATE TABLE profiles(id TEXT PRIMARY KEY, name TEXT NOT NULL, preset TEXT NOT NULL, style TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '');
   CREATE TABLE knowledge_documents(id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, name TEXT NOT NULL, kind TEXT NOT NULL, created_at INTEGER);
   CREATE TABLE knowledge_chunks(id TEXT PRIMARY KEY, document_id TEXT NOT NULL, ord INTEGER, section TEXT, text TEXT NOT NULL,
     trust TEXT NOT NULL DEFAULT 'user_provided');
   CREATE INDEX ix_chunk_doc ON knowledge_chunks(document_id);
   CREATE TABLE usage_events(id TEXT PRIMARY KEY, session_id TEXT, provider TEXT, model TEXT, at INTEGER,
     input_tokens INTEGER, output_tokens INTEGER, cost_usd REAL);
   CREATE INDEX ix_usage_at ON usage_events(at);
   CREATE TABLE app_diagnostics(id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, kind TEXT, data TEXT);`,
  // 2: the study domain. A profile is a course with an assignment text; materials are code files or documents and keep
  // their whole text (for whole-file context) and, for code, the line range of every chunk.
  `ALTER TABLE profiles ADD COLUMN assignment TEXT NOT NULL DEFAULT '';
   ALTER TABLE profiles DROP COLUMN preset;
   UPDATE profiles SET style='simple' WHERE style NOT IN ('short','natural','academic','simple');
   ALTER TABLE knowledge_documents ADD COLUMN lang TEXT NOT NULL DEFAULT '';
   ALTER TABLE knowledge_documents ADD COLUMN body TEXT NOT NULL DEFAULT '';
   ALTER TABLE knowledge_documents ADD COLUMN lines INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE knowledge_documents ADD COLUMN tokens INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE knowledge_chunks ADD COLUMN start_line INTEGER;
   ALTER TABLE knowledge_chunks ADD COLUMN end_line INTEGER;
   UPDATE knowledge_documents SET kind='doc', lang='text' WHERE kind NOT IN ('code','doc');
   UPDATE knowledge_documents SET body=COALESCE((SELECT group_concat(text, char(10) || char(10)) FROM
     (SELECT text FROM knowledge_chunks c WHERE c.document_id=knowledge_documents.id ORDER BY ord)), '');
   UPDATE knowledge_documents SET lines=LENGTH(body)-LENGTH(REPLACE(body, char(10), ''))+1, tokens=(LENGTH(body)+2)/3 WHERE body!='';
   CREATE INDEX ix_doc_profile ON knowledge_documents(profile_id);`,
  // 3: saved subject workspaces keep their own defense mode and answer language. NULL until the app fills them from the
  // settings on its next start (adoptDefense), so an existing course keeps the mode and language the student had.
  `ALTER TABLE profiles ADD COLUMN defense_mode TEXT;
   ALTER TABLE profiles ADD COLUMN answer_lang TEXT;`,
  // 4: the last pre-defense drill of each workspace. «basis» fingerprints the files, assignment, notes, mode and language
  // it was made from, so the page can say when it no longer matches them.
  `CREATE TABLE drills(profile_id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, mode TEXT NOT NULL, lang TEXT NOT NULL,
     model TEXT NOT NULL, basis TEXT NOT NULL, items TEXT NOT NULL);`,
  // 5: the Capri Academy library of the signed-in account (lectures, skills, cheat sheets and tests from the bot), as the last
  // sync left it. A workspace gets its own copy of a file when the student adds it, so a later sync changes no workspace.
  `CREATE TABLE academy_items(id TEXT NOT NULL, chat_id TEXT NOT NULL, kind TEXT NOT NULL, folder TEXT NOT NULL, title TEXT NOT NULL,
     body TEXT NOT NULL, synced_at INTEGER NOT NULL, PRIMARY KEY(chat_id, id));`
]

type Row = Record<string, unknown>

export class Db {
  readonly sql: DatabaseSync

  constructor(path: string) {
    this.sql = new DatabaseSync(path)
    this.sql.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON;')
    this.migrate()
  }

  private migrate(): void {
    this.sql.exec('CREATE TABLE IF NOT EXISTS schema_version(version INTEGER NOT NULL)')
    const row = this.sql.prepare('SELECT MAX(version) AS v FROM schema_version').get() as { v: number | null }
    let v = row.v ?? 0
    while (v < MIGRATIONS.length) {
      this.tx(() => {
        this.sql.exec(MIGRATIONS[v])
        this.sql.prepare('INSERT INTO schema_version(version) VALUES (?)').run(v + 1)
      })
      v++
    }
  }

  tx<T>(fn: () => T): T {
    this.sql.exec('BEGIN')
    try {
      const r = fn()
      this.sql.exec('COMMIT')
      return r
    } catch (e) {
      this.sql.exec('ROLLBACK')
      throw e
    }
  }

  close(): void {
    this.sql.close()
  }

  /** I mark sessions left 'active' by a crash as 'interrupted'; their transcript is already on disk (WAL). */
  recoverInterrupted(): number {
    return Number(this.sql.prepare("UPDATE sessions SET status='interrupted', ended_at=COALESCE(ended_at, ?) WHERE status='active'").run(Date.now()).changes)
  }

  startSession(id: string, profileId: string, mode: string, title: string): void {
    this.sql
      .prepare("INSERT INTO sessions(id, started_at, status, profile_id, mode, title) VALUES (?,?,'active',?,?,?)")
      .run(id, Date.now(), profileId, mode, title)
  }

  endSession(id: string): void {
    this.sql.prepare("UPDATE sessions SET status='ended', ended_at=? WHERE id=?").run(Date.now(), id)
  }

  setSessionTitle(id: string, title: string): void {
    this.sql.prepare('UPDATE sessions SET title=? WHERE id=?').run(title, id)
  }

  addSegment(s: TranscriptSegment): void {
    this.sql
      .prepare('INSERT OR REPLACE INTO transcript_segments(id, session_id, source, start_ms, end_ms, text, lang) VALUES (?,?,?,?,?,?,?)')
      .run(s.segmentId, s.sessionId, s.source, s.startMs, s.endMs, s.text, s.lang)
  }

  upsertQuestion(q: QuestionEvent): void {
    this.sql
      .prepare(
        `INSERT OR REPLACE INTO questions(id, revision, session_id, source, text, kind, status, trigger, start_ms, end_ms, supersedes, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
      )
      .run(q.questionId, q.revision, q.sessionId, q.source, q.text, q.kind, q.status, q.trigger, q.startMs, q.endMs, q.supersedes, Date.now())
  }

  upsertAnswer(a: AnswerEvent): void {
    this.sql
      .prepare(
        `INSERT OR REPLACE INTO answers(id, session_id, question_id, revision, kind, provider, model, preset, text, status,
           first_token_ms, latency_ms, input_tokens, output_tokens, cost_usd, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      )
      .run(
        a.answerId,
        a.sessionId,
        a.questionId,
        a.revision,
        a.kind,
        a.provider,
        a.model,
        a.promptPreset,
        a.text,
        a.status,
        a.firstTokenMs,
        a.latencyMs,
        a.usage?.inputTokens ?? null,
        a.usage?.outputTokens ?? null,
        a.usageCostUsd,
        Date.now()
      )
  }

  addUsage(id: string, sessionId: string | null, provider: string, model: string, input: number, output: number, cost: number | null): void {
    this.sql
      .prepare('INSERT INTO usage_events(id, session_id, provider, model, at, input_tokens, output_tokens, cost_usd) VALUES (?,?,?,?,?,?,?,?)')
      .run(id, sessionId, provider, model, Date.now(), input, output, cost)
  }

  spentSince(ts: number): number {
    const r = this.sql.prepare('SELECT COALESCE(SUM(cost_usd),0) AS s FROM usage_events WHERE at >= ?').get(ts) as { s: number }
    return r.s
  }

  listSessions(query?: string, limit = 50): SessionSummary[] {
    const q = query?.trim()
    const rows = (
      q
        ? this.sql
            .prepare(
              `SELECT s.*, (SELECT COUNT(DISTINCT id) FROM questions WHERE session_id=s.id) AS qn FROM sessions s
             WHERE s.title LIKE ? OR EXISTS (SELECT 1 FROM transcript_segments t WHERE t.session_id=s.id AND t.text LIKE ?)
             ORDER BY started_at DESC LIMIT ?`
            )
            .all(`%${q}%`, `%${q}%`, limit)
        : this.sql
            .prepare('SELECT s.*, (SELECT COUNT(DISTINCT id) FROM questions WHERE session_id=s.id) AS qn FROM sessions s ORDER BY started_at DESC LIMIT ?')
            .all(limit)
    ) as Row[]
    return rows.map((r) => ({
      id: String(r.id),
      startedAt: Number(r.started_at),
      endedAt: r.ended_at == null ? null : Number(r.ended_at),
      status: r.status as SessionSummary['status'],
      title: String(r.title ?? ''),
      questions: Number(r.qn ?? 0)
    }))
  }

  sessionDetail(id: string): { session: Row | undefined; segments: Row[]; questions: Row[]; answers: Row[] } {
    return {
      session: this.sql.prepare('SELECT * FROM sessions WHERE id=?').get(id) as Row | undefined,
      segments: this.sql.prepare('SELECT * FROM transcript_segments WHERE session_id=? ORDER BY start_ms').all(id) as Row[],
      questions: this.sql.prepare('SELECT * FROM questions WHERE session_id=? ORDER BY created_at, revision').all(id) as Row[],
      answers: this.sql.prepare("SELECT * FROM answers WHERE session_id=? AND status IN ('done','error','cancelled') ORDER BY created_at").all(id) as Row[]
    }
  }

  /** The most recent finished session that has any transcript — the one "Continue previous session" picks up. */
  lastResumable(): ResumableSession | null {
    const r = this.sql
      .prepare(
        `SELECT s.*, (SELECT COUNT(*) FROM transcript_segments t WHERE t.session_id=s.id) AS segs
         FROM sessions s WHERE s.status!='active' ORDER BY COALESCE(s.ended_at, s.started_at) DESC LIMIT 1`
      )
      .get() as Row | undefined
    if (!r || Number(r.segs) === 0) return null
    return {
      id: String(r.id),
      title: String(r.title ?? ''),
      startedAt: Number(r.started_at),
      endedAt: r.ended_at == null ? null : Number(r.ended_at),
      mode: (String(r.mode ?? 'live') as ResumableSession['mode']) || 'live',
      interrupted: r.status === 'interrupted',
      segments: Number(r.segs)
    }
  }

  sessionSegments(id: string): TranscriptSegment[] {
    return (this.sql.prepare('SELECT * FROM transcript_segments WHERE session_id=? ORDER BY start_ms').all(id) as Row[]).map((r) => ({
      sessionId: String(r.session_id),
      segmentId: String(r.id),
      source: r.source as Source,
      startMs: Number(r.start_ms),
      endMs: Number(r.end_ms),
      text: String(r.text),
      isFinal: true,
      lang: r.lang == null ? null : String(r.lang)
    }))
  }

  deleteSession(id: string): void {
    this.tx(() => {
      for (const t of ['transcript_segments', 'questions', 'answers', 'usage_events']) {
        this.sql.prepare(`DELETE FROM ${t} WHERE session_id=?`).run(id)
      }
      this.sql.prepare('DELETE FROM sessions WHERE id=?').run(id)
    })
    this.purgeWal()
  }

  deleteAllHistory(): void {
    this.tx(() => {
      for (const t of ['transcript_segments', 'questions', 'answers', 'usage_events', 'sessions', 'app_diagnostics']) {
        this.sql.exec(`DELETE FROM ${t}`)
      }
    })
    this.sql.exec('VACUUM')
    this.purgeWal()
  }

  // secure_delete zeroes freed pages in the main file, but the WAL still holds the old page images until checkpointed.
  private purgeWal(): void {
    this.sql.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  }

  listProfiles(): Workspace[] {
    const rows = this.sql
      .prepare('SELECT p.*, (SELECT COUNT(*) FROM knowledge_documents d WHERE d.profile_id=p.id) AS files FROM profiles p ORDER BY p.name')
      .all() as Row[]
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      style: r.style as Profile['style'],
      assignment: String(r.assignment ?? ''),
      notes: String(r.notes ?? ''),
      defenseMode: isDefenseMode(r.defense_mode) ? r.defense_mode : 'lab',
      answerLang: isAnswerLang(r.answer_lang) ? r.answer_lang : 'uk',
      files: Number(r.files ?? 0)
    }))
  }

  /** Writes the content of a profile. Its defense mode and answer language are kept: they change only with setDefense. */
  upsertProfile(p: Profile): void {
    this.sql
      .prepare(
        `INSERT INTO profiles(id, name, style, assignment, notes) VALUES (?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET name=excluded.name, style=excluded.style, assignment=excluded.assignment, notes=excluded.notes`
      )
      .run(p.id, p.name, p.style, p.assignment, p.notes)
  }

  renameProfile(id: string, name: string): void {
    this.sql.prepare('UPDATE profiles SET name=? WHERE id=?').run(name, id)
  }

  setDefense(id: string, mode: DefenseMode, lang: Lang): void {
    this.sql.prepare('UPDATE profiles SET defense_mode=?, answer_lang=? WHERE id=?').run(mode, lang, id)
  }

  /** Workspaces from before migration 3 (or created by older code) take the current mode and language once. */
  adoptDefense(mode: DefenseMode, lang: Lang): void {
    this.sql.prepare('UPDATE profiles SET defense_mode=COALESCE(defense_mode, ?), answer_lang=COALESCE(answer_lang, ?)').run(mode, lang)
  }

  deleteProfile(id: string): void {
    this.tx(() => {
      for (const d of this.listDocs(id)) this.deleteDocInner(d.id)
      this.sql.prepare('DELETE FROM drills WHERE profile_id=?').run(id)
      this.sql.prepare('DELETE FROM profiles WHERE id=?').run(id)
    })
  }

  /** One drill per workspace: a new one replaces the last. */
  saveDrill(d: Drill, basis: string): void {
    this.sql
      .prepare('INSERT OR REPLACE INTO drills(profile_id, created_at, mode, lang, model, basis, items) VALUES (?,?,?,?,?,?,?)')
      .run(d.profileId, d.createdAt, d.mode, d.lang, d.model, basis, JSON.stringify(d.items))
  }

  /** The stored drill goes through the same checks as a fresh one: the file is not trusted more than the model. */
  getDrill(profileId: string): { drill: Drill; basis: string } | null {
    const r = this.sql.prepare('SELECT * FROM drills WHERE profile_id=?').get(profileId) as Row | undefined
    if (!r) return null
    let items: DrillItem[] = []
    try {
      items = sanitizeDrillItems(JSON.parse(String(r.items)))
    } catch {
      /* an unreadable row reads as no drill */
    }
    if (!items.length) return null
    return {
      drill: {
        profileId,
        createdAt: Number(r.created_at),
        mode: isDefenseMode(r.mode) ? r.mode : 'lab',
        lang: isAnswerLang(r.lang) ? r.lang : 'uk',
        model: String(r.model ?? '').slice(0, 200),
        items
      },
      basis: String(r.basis)
    }
  }

  deleteDrill(profileId: string): void {
    this.sql.prepare('DELETE FROM drills WHERE profile_id=?').run(profileId)
  }

  /** A material with the same name in the course is replaced: importing a fixed file again must not leave two versions. */
  addDocument(doc: NewMaterial, chunks: NewChunk[], at = Date.now()): void {
    this.tx(() => {
      const old = this.sql.prepare('SELECT id FROM knowledge_documents WHERE profile_id=? AND name=?').all(doc.profileId, doc.name) as Row[]
      for (const o of old) this.deleteDocInner(String(o.id))
      this.sql
        .prepare('INSERT INTO knowledge_documents(id, profile_id, name, kind, lang, body, lines, tokens, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(doc.id, doc.profileId, doc.name, doc.kind, doc.lang, doc.body, doc.lines, doc.tokens, at)
      const ins = this.sql.prepare(
        "INSERT INTO knowledge_chunks(id, document_id, ord, section, text, trust, start_line, end_line) VALUES (?,?,?,?,?,'user_provided',?,?)"
      )
      chunks.forEach((c, i) => ins.run(c.id, doc.id, i, c.section, c.text, c.startLine ?? null, c.endLine ?? null))
    })
  }

  listDocs(profileId: string): KnowledgeDoc[] {
    return (
      this.sql
        .prepare(
          `SELECT d.id, d.profile_id, d.name, d.kind, d.lang, LENGTH(d.body) AS chars, d.lines, d.tokens, d.created_at,
             (SELECT COUNT(*) FROM knowledge_chunks c WHERE c.document_id=d.id) AS n
           FROM knowledge_documents d WHERE profile_id=? ORDER BY created_at, name`
        )
        .all(profileId) as Row[]
    ).map((r) => ({
      id: String(r.id),
      profileId: String(r.profile_id),
      name: String(r.name),
      kind: r.kind as KnowledgeDoc['kind'],
      lang: String(r.lang ?? ''),
      chars: Number(r.chars ?? 0),
      lines: Number(r.lines ?? 0),
      tokens: Number(r.tokens ?? 0),
      chunks: Number(r.n),
      createdAt: Number(r.created_at)
    }))
  }

  materialsForProfile(profileId: string): Material[] {
    return (
      this.sql.prepare('SELECT id, name, kind, lang, body, lines, tokens FROM knowledge_documents WHERE profile_id=? ORDER BY created_at, name').all(profileId) as Row[]
    ).map((r) => ({
      id: String(r.id),
      name: String(r.name),
      kind: r.kind as MaterialKind,
      lang: String(r.lang ?? ''),
      body: String(r.body ?? ''),
      lines: Number(r.lines ?? 0),
      tokens: Number(r.tokens ?? 0)
    }))
  }

  chunksForProfile(profileId: string): Chunk[] {
    return (
      this.sql
        .prepare(
          `SELECT c.*, d.name AS doc_name, d.kind AS doc_kind, d.lang AS doc_lang FROM knowledge_chunks c
           JOIN knowledge_documents d ON d.id=c.document_id WHERE d.profile_id=? ORDER BY d.created_at, d.name, c.ord`
        )
        .all(profileId) as Row[]
    ).map((r) => ({
      id: String(r.id),
      documentId: String(r.document_id),
      docName: String(r.doc_name),
      kind: r.doc_kind as Chunk['kind'],
      lang: String(r.doc_lang ?? ''),
      section: String(r.section ?? ''),
      text: String(r.text),
      startLine: r.start_line == null ? undefined : Number(r.start_line),
      endLine: r.end_line == null ? undefined : Number(r.end_line)
    }))
  }

  /** The course this document belongs to, or null when there is no such document. */
  docProfile(id: string): string | null {
    const r = this.sql.prepare('SELECT profile_id FROM knowledge_documents WHERE id=?').get(id) as Row | undefined
    return r ? String(r.profile_id) : null
  }

  deleteDoc(id: string): void {
    this.tx(() => this.deleteDocInner(id))
  }

  clearDocs(profileId: string): number {
    return this.tx(() => {
      const docs = this.listDocs(profileId)
      for (const d of docs) this.deleteDocInner(d.id)
      return docs.length
    })
  }

  private deleteDocInner(id: string): void {
    this.sql.prepare('DELETE FROM knowledge_chunks WHERE document_id=?').run(id)
    this.sql.prepare('DELETE FROM knowledge_documents WHERE id=?').run(id)
  }

  /** A sync replaces the whole library of the account: files removed in the bot disappear here too. */
  replaceAcademy(chatId: string, items: { id: string; kind: AcademyKind; folder: string; title: string; body: string }[], at = Date.now()): void {
    this.tx(() => {
      this.sql.prepare('DELETE FROM academy_items WHERE chat_id=?').run(chatId)
      const ins = this.sql.prepare('INSERT OR REPLACE INTO academy_items(id, chat_id, kind, folder, title, body, synced_at) VALUES (?,?,?,?,?,?,?)')
      for (const i of items) ins.run(i.id, chatId, i.kind, i.folder, i.title, i.body, at)
    })
  }

  academyItems(chatId: string): AcademyItem[] {
    return (
      this.sql
        .prepare('SELECT id, kind, folder, title, LENGTH(body) AS chars, synced_at FROM academy_items WHERE chat_id=? ORDER BY kind, folder, title')
        .all(chatId) as Row[]
    ).map((r) => ({
      id: String(r.id),
      kind: r.kind as AcademyKind,
      folder: String(r.folder),
      title: String(r.title),
      chars: Number(r.chars),
      syncedAt: Number(r.synced_at)
    }))
  }

  academyBody(chatId: string, id: string): (AcademyItem & { body: string }) | null {
    const r = this.sql.prepare('SELECT id, kind, folder, title, body, synced_at FROM academy_items WHERE chat_id=? AND id=?').get(chatId, id) as Row | undefined
    if (!r) return null
    const body = String(r.body)
    return {
      id: String(r.id),
      kind: r.kind as AcademyKind,
      folder: String(r.folder),
      title: String(r.title),
      chars: body.length,
      syncedAt: Number(r.synced_at),
      body
    }
  }

  /** Signing out forgets the library of every account: the next student at this computer must not see it. */
  clearAcademy(): void {
    this.sql.prepare('DELETE FROM academy_items').run()
  }

  logDiag(kind: string, data: unknown): void {
    this.sql.prepare('INSERT INTO app_diagnostics(at, kind, data) VALUES (?,?,?)').run(Date.now(), kind, JSON.stringify(data))
    this.sql.prepare('DELETE FROM app_diagnostics WHERE id <= (SELECT MAX(id) - 2000 FROM app_diagnostics)').run()
  }

  recentDiag(limit = 200): { at: number; kind: string; data: string }[] {
    return this.sql.prepare('SELECT at, kind, data FROM app_diagnostics ORDER BY id DESC LIMIT ?').all(limit) as { at: number; kind: string; data: string }[]
  }
}
