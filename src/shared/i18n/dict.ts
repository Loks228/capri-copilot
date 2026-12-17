// Russian source text → [English, Ukrainian, Simplified Chinese]. Grouped by the folder that uses a key first.
// tests/i18n.test.ts fails if a key used in src/ is missing here or unused, or if a translation is empty or loses a placeholder.
export const DICT: Record<string, [en: string, uk: string, zh: string]> = {
  // main/asr
  'Base — быстрая, для CPU': ['Base — fast, for CPU', 'Base — швидка, для CPU', 'Base — 快速，适合 CPU'],
  'Small — точнее, медленнее на CPU': ['Small — more accurate, slower on CPU', 'Small — точніша, повільніша на CPU', 'Small — 更准确，CPU 上较慢'],
  'Large v3 Turbo — лучшая точность, нужна NVIDIA': [
    'Large v3 Turbo — best accuracy, needs NVIDIA',
    'Large v3 Turbo — найкраща точність, потрібна NVIDIA',
    'Large v3 Turbo — 准确度最高，需要 NVIDIA'
  ],
  'Неизвестная модель {name}': ['Unknown model {name}', 'Невідома модель {name}', '未知模型 {name}'],
  'Контрольная сумма модели не совпала ({v}…) — файл удалён': [
    'Model checksum mismatch ({v}…) — the file was deleted',
    'Контрольна сума моделі не збіглася ({v}…) — файл видалено',
    '模型校验和不匹配（{v}…）— 文件已删除'
  ],
  'Контрольная сумма архива не совпала ({v}…) — файл удалён': [
    'Archive checksum mismatch ({v}…) — the file was deleted',
    'Контрольна сума архіву не збіглася ({v}…) — файл видалено',
    '压缩包校验和不匹配（{v}…）— 文件已删除'
  ],
  'В архиве нет whisper-server.exe': ['whisper-server.exe is missing from the archive', 'В архіві немає whisper-server.exe', '压缩包中没有 whisper-server.exe'],
  'Загрузка не удалась: HTTP {status}': ['Download failed: HTTP {status}', 'Завантаження не вдалося: HTTP {status}', '下载失败：HTTP {status}'],
  '{cmd} завершился с кодом {code}': ['{cmd} exited with code {code}', '{cmd} завершився з кодом {code}', '{cmd} 退出，代码 {code}'],
  'Не установлен движок распознавания': ['The recognition engine is not installed', 'Рушій розпізнавання не встановлено', '未安装语音识别引擎'],
  'Нет модели {v}': ['Model {v} is missing', 'Немає моделі {v}', '缺少模型 {v}'],
  'Распознавание остановилось (код {code}): {hint}': [
    'Speech recognition stopped (code {code}): {hint}',
    'Розпізнавання зупинилося (код {code}): {hint}',
    '语音识别已停止（代码 {code}）：{hint}'
  ],
  'Распознавание остановилось (код {code}) — перезапуск': [
    'Speech recognition stopped (code {code}) — restarting',
    'Розпізнавання зупинилося (код {code}) — перезапуск',
    '语音识别已停止（代码 {code}）— 正在重启'
  ],
  'Распознавание не ответило за {s} с — перезапуск': [
    'Speech recognition did not respond within {s} s — restarting',
    'Розпізнавання не відповіло за {s} с — перезапуск',
    '语音识别 {s} 秒内无响应 — 正在重启'
  ],
  'Распознавание не успевает за речью, пропущено фраз: {n}. Выберите модель поменьше или движок CUDA в «Настройки → Распознавание».': [
    'Speech recognition cannot keep up, phrases skipped: {n}. Choose a smaller model or the CUDA engine in «Settings → Recognition».',
    'Розпізнавання не встигає за мовленням, пропущено фраз: {n}. Виберіть меншу модель або рушій CUDA у «Налаштування → Розпізнавання».',
    '语音识别跟不上语速，已跳过 {n} 句。请在“设置 → 语音识别”中选择更小的模型或 CUDA 引擎。'
  ],
  'Не найден Microsoft Visual C++ Redistributable 2015–2022 (x64): без него whisper-server не запустится. Установите его с сайта Microsoft (vc_redist.x64.exe) и повторите.':
    [
      'Microsoft Visual C++ Redistributable 2015–2022 (x64) was not found: whisper-server will not start without it. Install it from Microsoft (vc_redist.x64.exe) and try again.',
      'Не знайдено Microsoft Visual C++ Redistributable 2015–2022 (x64): без нього whisper-server не запуститься. Установіть його з сайту Microsoft (vc_redist.x64.exe) і спробуйте ще раз.',
      '未找到 Microsoft Visual C++ Redistributable 2015–2022 (x64)：缺少它 whisper-server 无法启动。请从 Microsoft 官网安装（vc_redist.x64.exe）后重试。'
    ],
  'Процессор не поддерживает AVX: сборки whisper.cpp для Windows на нём, скорее всего, не запустятся. Распознавание речи на этом компьютере недоступно — вопросы можно вводить текстом.':
    [
      'The CPU does not support AVX: the Windows builds of whisper.cpp will most likely not run on it. Speech recognition is unavailable on this computer — you can type questions instead.',
      'Процесор не підтримує AVX: збірки whisper.cpp для Windows на ньому, найімовірніше, не запустяться. Розпізнавання мовлення на цьому комп’ютері недоступне — питання можна вводити текстом.',
      '处理器不支持 AVX：Windows 版 whisper.cpp 很可能无法在其上运行。此电脑无法使用语音识别 — 可以改为输入文字提问。'
    ],
  'Не удалось открыть локальный порт на 127.0.0.1: распознавание работает как локальный сервер. Проверьте, не блокирует ли антивирус или файрвол локальные подключения.':
    [
      'Could not open a local port on 127.0.0.1: speech recognition runs as a local server. Check whether an antivirus or firewall blocks local connections.',
      'Не вдалося відкрити локальний порт на 127.0.0.1: розпізнавання працює як локальний сервер. Перевірте, чи не блокує антивірус або файрвол локальні підключення.',
      '无法在 127.0.0.1 上打开本地端口：语音识别以本地服务器方式运行。请检查杀毒软件或防火墙是否阻止了本地连接。'
    ],
  'Пробный запуск whisper-server не удался': ['A test run of whisper-server failed', 'Пробний запуск whisper-server не вдався', 'whisper-server 试运行失败'],
  'модель Silero не найдена: {modelPath}': ['Silero model not found: {modelPath}', 'модель Silero не знайдено: {modelPath}', '未找到 Silero 模型：{modelPath}'],
  'не хватает Microsoft Visual C++ Redistributable (x64) — установите его с сайта Microsoft и перезапустите': [
    'Microsoft Visual C++ Redistributable (x64) is missing — install it from Microsoft and restart',
    'бракує Microsoft Visual C++ Redistributable (x64) — встановіть його з сайту Microsoft і перезапустіть',
    '缺少 Microsoft Visual C++ Redistributable (x64) — 请从 Microsoft 官网安装后重启'
  ],
  'процессор, похоже, без нужных инструкций (AVX) — на старом CPU whisper.cpp может не запускаться': [
    'the CPU seems to lack the required instructions (AVX) — whisper.cpp may not run on an old CPU',
    'процесор, схоже, без потрібних інструкцій (AVX) — на старому CPU whisper.cpp може не запускатися',
    '处理器似乎缺少所需指令（AVX）— whisper.cpp 可能无法在旧 CPU 上运行'
  ],
  'ошибка CUDA/видеокарты — обновите драйвер NVIDIA или выберите CPU-движок в «Настройки → Распознавание»': [
    'CUDA/GPU error — update the NVIDIA driver or choose the CPU engine in «Settings → Recognition»',
    'помилка CUDA/відеокарти — оновіть драйвер NVIDIA або виберіть CPU-рушій у «Налаштування → Розпізнавання»',
    'CUDA/显卡错误 — 请更新 NVIDIA 驱动，或在“设置 → 语音识别”中选择 CPU 引擎'
  ],
  'файл модели повреждён или несовместим — удалите и скачайте модель заново': [
    'the model file is corrupt or incompatible — delete it and download the model again',
    'файл моделі пошкоджений або несумісний — видаліть і завантажте модель знову',
    '模型文件已损坏或不兼容 — 请删除后重新下载模型'
  ],
  'порт занят другим процессом — закройте лишние копии и попробуйте снова': [
    'the port is used by another process — close extra copies and try again',
    'порт зайнятий іншим процесом — закрийте зайві копії і спробуйте знову',
    '端口被其他进程占用 — 请关闭多余的副本后重试'
  ],
  'аварийное завершение (access violation) — возможно, повреждён движок или модель; переустановите распознавание': [
    'crashed (access violation) — the engine or model may be damaged; reinstall recognition',
    'аварійне завершення (access violation) — можливо, пошкоджено рушій або модель; перевстановіть розпізнавання',
    '异常退出（access violation）— 引擎或模型可能已损坏，请重新安装语音识别'
  ],
  'запуск заблокирован (антивирус или права доступа) — добавьте папку приложения в исключения': [
    'launch blocked (antivirus or permissions) — add the app folder to the exclusions',
    'запуск заблоковано (антивірус або права доступу) — додайте папку застосунку у винятки',
    '启动被阻止（杀毒软件或权限）— 请将应用文件夹加入例外'
  ],
  'Не удалось запустить whisper-server ({code}): {hint}': [
    'Could not start whisper-server ({code}): {hint}',
    'Не вдалося запустити whisper-server ({code}): {hint}',
    '无法启动 whisper-server（{code}）：{hint}'
  ],
  'файл движка не найден — установите распознавание заново': [
    'the engine file was not found — install speech recognition again',
    'файл рушія не знайдено — установіть розпізнавання ще раз',
    '未找到引擎文件 — 请重新安装语音识别'
  ],
  'файл движка повреждён или заблокирован антивирусом — установите распознавание заново': [
    'the engine file is damaged or blocked by an antivirus — install speech recognition again',
    'файл рушія пошкоджено або заблоковано антивірусом — установіть розпізнавання ще раз',
    '引擎文件已损坏或被杀毒软件阻止 — 请重新安装语音识别'
  ],
  'whisper-server завершился при запуске': ['whisper-server exited on startup', 'whisper-server завершився під час запуску', 'whisper-server 启动时退出'],
  'whisper-server не ответил за 60 с': ['whisper-server did not respond within 60 s', 'whisper-server не відповів за 60 с', 'whisper-server 60 秒内无响应'],
  ' (код {exitCode})': [' (code {exitCode})', ' (код {exitCode})', '（代码 {exitCode}）'],
  ' — вывод: {v}': [' — output: {v}', ' — вивід: {v}', ' — 输出：{v}'],
  // macOS
  'Движок whisper-server не найден. Установите его в Терминале командой «brew install whisper-cpp» (нужен Homebrew, brew.sh), затем нажмите кнопку ещё раз.': [
    'The whisper-server engine was not found. Install it in Terminal with “brew install whisper-cpp” (needs Homebrew, brew.sh), then press the button again.',
    'Рушій whisper-server не знайдено. Установіть його в Терміналі командою «brew install whisper-cpp» (потрібен Homebrew, brew.sh), потім натисніть кнопку ще раз.',
    '未找到 whisper-server 引擎。请在“终端”中运行 brew install whisper-cpp 安装（需要 Homebrew，brew.sh），然后再次点击按钮。'
  ],
  'Сбой распознавания, потеряно фраз: {n}. Вопрос можно ввести вручную.': [
    'Speech recognition failed, phrases lost: {n}. You can type the question in.',
    'Збій розпізнавання, втрачено фраз: {n}. Питання можна ввести вручну.',
    '语音识别出错，已丢失 {n} 句。您可以手动输入问题。'
  ],
  'Распознавание не успевает за речью, пропущено фраз: {n}. Выберите модель поменьше в «Настройки → Распознавание».': [
    'Speech recognition cannot keep up, phrases skipped: {n}. Choose a smaller model in «Settings → Recognition».',
    'Розпізнавання не встигає за мовленням, пропущено фраз: {n}. Виберіть меншу модель у «Налаштування → Розпізнавання».',
    '语音识别跟不上语速，已跳过 {n} 句。请在“设置 → 语音识别”中选择更小的模型。'
  ],
  'не загрузилась библиотека whisper.cpp — переустановите движок в Терминале: brew reinstall whisper-cpp': [
    'a whisper.cpp library failed to load — reinstall the engine in Terminal: brew reinstall whisper-cpp',
    'не завантажилася бібліотека whisper.cpp — перевстановіть рушій у Терміналі: brew reinstall whisper-cpp',
    'whisper.cpp 的库加载失败 — 请在“终端”中重新安装引擎：brew reinstall whisper-cpp'
  ],
  Быстрый: ['Fast', 'Швидкий', '快速'],
  '≈150 МБ': ['≈150 MB', '≈150 МБ', '≈150 MB'],
  'Самая лёгкая модель.': ['The lightest model.', 'Найлегша модель.', '最轻量的模型。'],
  Точнее: ['More accurate', 'Точніше', '更准确'],
  '≈490 МБ': ['≈490 MB', '≈490 МБ', '≈490 MB'],
  'Медленнее, но лучше на акцентах.': ['Slower, but better with accents.', 'Повільніше, але краще з акцентами.', '较慢，但对口音识别更好。'],
  Максимум: ['Maximum', 'Максимум', '最高'],
  '≈580 МБ': ['≈580 MB', '≈580 МБ', '≈580 MB'],
  'Large v3 Turbo — лучшая точность. Первый запуск прогревается.': [
    'Large v3 Turbo — the best accuracy. The first start warms up.',
    'Large v3 Turbo — найкраща точність. Перший запуск прогрівається.',
    'Large v3 Turbo — 准确度最高。首次启动需要预热。'
  ],
  'На macOS движок ставится отдельно, в Терминале:': [
    'On macOS the engine is installed separately, in Terminal:',
    'На macOS рушій установлюється окремо, у Терміналі:',
    '在 macOS 上需要在“终端”中单独安装引擎：'
  ],
  'Модель приложение скачает само.': ['The app downloads the model itself.', 'Модель застосунок завантажить сам.', '模型由应用自动下载。'],
  'нет доступа «Запись экрана и системного звука». Включите Capri CoPilot в Системных настройках → Конфиденциальность и безопасность и перезапустите приложение':
    [
      'no “Screen & System Audio Recording” access. Turn Capri CoPilot on in System Settings → Privacy & Security and restart the app',
      'немає доступу «Запис екрана й системного звуку». Увімкніть Capri CoPilot у Системних налаштуваннях → Приватність і безпека та перезапустіть застосунок',
      '没有“录屏与系统录音”权限。请在“系统设置 → 隐私与安全性”中打开 Capri CoPilot，然后重新启动应用'
    ],
  'macOS не отдаёт системный звук. Включите Capri CoPilot в Системных настройках → Конфиденциальность и безопасность → «Запись экрана и системного звука» и перезапустите приложение':
    [
      'macOS does not provide the system audio. Turn Capri CoPilot on in System Settings → Privacy & Security → “Screen & System Audio Recording” and restart the app',
      'macOS не віддає системний звук. Увімкніть Capri CoPilot у Системних налаштуваннях → Приватність і безпека → «Запис екрана й системного звуку» та перезапустіть застосунок',
      'macOS 未提供系统声音。请在“系统设置 → 隐私与安全性 → 录屏与系统录音”中打开 Capri CoPilot，然后重新启动应用'
    ],
  'нет доступа к микрофону. Включите Capri CoPilot в Системных настройках → Конфиденциальность и безопасность → «Микрофон»': [
    'no microphone access. Turn Capri CoPilot on in System Settings → Privacy & Security → Microphone',
    'немає доступу до мікрофона. Увімкніть Capri CoPilot у Системних налаштуваннях → Приватність і безпека → «Мікрофон»',
    '没有麦克风权限。请在“系统设置 → 隐私与安全性 → 麦克风”中打开 Capri CoPilot'
  ],
  'Запись экрана и системного звука': ['Screen & System Audio Recording', 'Запис екрана й системного звуку', '录屏与系统录音'],
  'Открыть Системные настройки: {pane}': ['Open System Settings: {pane}', 'Відкрити Системні налаштування: {pane}', '打开系统设置：{pane}'],
  'Нет доступа к микрофону: ваша речь не распознаётся.': [
    'No microphone access: your speech is not recognized.',
    'Немає доступу до мікрофона: ваше мовлення не розпізнається.',
    '没有麦克风权限：无法识别您的语音。'
  ],
  'Включите Capri CoPilot в списке и перезапустите приложение.': [
    'Turn Capri CoPilot on in the list and restart the app.',
    'Увімкніть Capri CoPilot у списку та перезапустіть застосунок.',
    '请在列表中打开 Capri CoPilot，然后重新启动应用。'
  ],
  'Тишина. Проверьте выбранный микрофон и его громкость в Системных настройках → Звук.': [
    'Silence. Check the selected microphone and its volume in System Settings → Sound.',
    'Тиша. Перевірте вибраний мікрофон і його гучність у Системних налаштуваннях → Звук.',
    '无声。请检查所选麦克风及其在“系统设置 → 声音”中的音量。'
  ],
  'Весь звук, который играет Mac. Нужен доступ «Запись экрана и системного звука».': [
    'Everything the Mac plays. Needs “Screen & System Audio Recording” access.',
    'Увесь звук, який грає Mac. Потрібен доступ «Запис екрана й системного звуку».',
    'Mac 播放的全部声音。需要“录屏与系统录音”权限。'
  ],
  'Если при проверке тишина, хотя звук играет, посмотрите, включён ли Capri CoPilot в этом списке.': [
    'If the check hears silence while sound is playing, see whether Capri CoPilot is on in this list.',
    'Якщо під час перевірки тиша, хоча звук грає, перевірте, чи ввімкнено Capri CoPilot у цьому списку.',
    '如果正在播放声音但检测为无声，请查看 Capri CoPilot 是否已在此列表中打开。'
  ],
  'Хранилище ключей (Связка ключей)': ['Key storage (Keychain)', 'Сховище ключів (В’язка ключів)', '密钥存储（钥匙串）'],
  'Ключи шифруются системой macOS под вашей учётной записью': [
    'Keys are encrypted by macOS under your user account',
    'Ключі шифруються системою macOS під вашим обліковим записом',
    '密钥由 macOS 使用您的用户帐户加密'
  ],
  'Системное шифрование (Связка ключей) недоступно — ключ не сохранён': [
    'System encryption (Keychain) is unavailable — the key was not saved',
    'Системне шифрування (В’язка ключів) недоступне — ключ не збережено',
    '系统加密（钥匙串）不可用 — 密钥未保存'
  ],
  'Ключ шифруется macOS (Связка ключей) и не попадает в настройки, логи и экспорт.': [
    'The key is encrypted by macOS (Keychain) and never ends up in settings, logs or exports.',
    'Ключ шифрується macOS (В’язка ключів) і не потрапляє в налаштування, журнали й експорт.',
    '密钥由 macOS（钥匙串）加密，不会出现在设置、日志和导出中。'
  ],
  'ключ зашифрован': ['key encrypted', 'ключ зашифровано', '密钥已加密'],
  'Это системный флаг macOS (NSWindowSharingNone), и программы на ScreenCaptureKit могут его не учитывать. Он': [
    'This is a macOS system flag (NSWindowSharingNone), and programs built on ScreenCaptureKit may ignore it. It',
    'Це системний прапорець macOS (NSWindowSharingNone), і програми на ScreenCaptureKit можуть його не враховувати. Він',
    '这是 macOS 系统标志（NSWindowSharingNone），基于 ScreenCaptureKit 的程序可能会忽略它。它'
  ],
  'На macOS ни один способ захвата нами не проверен — проверьте сами по шагам выше.': [
    'On macOS we have not checked any capture method — check it yourself with the steps above.',
    'На macOS ми не перевірили жодного способу захоплення — перевірте самі за кроками вище.',
    '在 macOS 上我们尚未验证任何捕获方式 — 请按上述步骤自行检查。'
  ],
  'Тот же системный флаг. Если на звонке попросят показать экран, окна Capri CoPilot могут не попасть в поток — но вы их видите. Не гарантия: зависит от программы захвата.':
    [
      'The same system flag. If you are asked to share your screen on a call, Capri CoPilot windows may stay out of the stream — but you still see them. Not a guarantee: it depends on the capture program.',
      'Той самий системний прапорець. Якщо під час дзвінка попросять показати екран, вікна Capri CoPilot можуть не потрапити в потік — але ви їх бачите. Не гарантія: залежить від програми захоплення.',
      '同一个系统标志。如果通话中被要求共享屏幕，Capri CoPilot 的窗口可能不会出现在画面中 — 但您自己能看到。这不是保证：取决于捕获程序。'
    ],
  '. Ключи — в отдельном файле, зашифрованном macOS (Связка ключей). Сырое аудио не сохраняется.': [
    '. Keys are in a separate file encrypted by macOS (Keychain). Raw audio is never saved.',
    '. Ключі — в окремому файлі, зашифрованому macOS (В’язка ключів). Сире аудіо не зберігається.',
    '。密钥保存在由 macOS（钥匙串）加密的单独文件中。原始音频不会被保存。'
  ],
  'Работают из любой программы (IDE, Zoom, OBS) и не перехватывают остальной ввод. Нажмите «Изменить», затем сочетание с ⌃, ⌥, ⇧ или ⌘.': [
    'They work from any program (IDE, Zoom, OBS) and do not intercept other input. Press “Change”, then a combination with ⌃, ⌥, ⇧ or ⌘.',
    'Працюють із будь-якої програми (IDE, Zoom, OBS) і не перехоплюють решту вводу. Натисніть «Змінити», потім сполучення з ⌃, ⌥, ⇧ або ⌘.',
    '在任何程序（IDE、Zoom、OBS）中均可使用，不会拦截其他输入。点击“更改”，然后按包含 ⌃、⌥、⇧ 或 ⌘ 的组合键。'
  ],
  // main/audio
  'Недопустимый ID захвата': ['Invalid capture ID', 'Неприпустимий ID захоплення', '无效的捕获 ID'],
  'Недопустимое устройство вывода': ['Invalid output device', 'Неприпустимий пристрій виводу', '无效的输出设备'],
  'Сочетание {keys} уже назначено на «{action}». Выберите другое.': [
    '{keys} is already assigned to “{action}”. Choose another one.',
    'Сполучення {keys} уже призначено на «{action}». Виберіть інше.',
    '{keys} 已分配给“{action}”。请选择其他组合。'
  ],
  'Сочетание {keys} занято системой или другой программой, прежняя клавиша осталась. Выберите другое.': [
    '{keys} is taken by the system or another program; the previous key is kept. Choose another one.',
    'Сполучення {keys} зайняте системою або іншою програмою, попередню клавішу збережено. Виберіть інше.',
    '{keys} 已被系统或其他程序占用，原来的按键保持不变。请选择其他组合。'
  ],
  'Сочетание {keys} нельзя использовать как глобальное, прежняя клавиша осталась. Выберите другое.': [
    '{keys} cannot be used as a global shortcut; the previous key is kept. Choose another one.',
    'Сполучення {keys} не можна використати як глобальне, попередню клавішу збережено. Виберіть інше.',
    '{keys} 不能用作全局快捷键，原来的按键保持不变。请选择其他组合。'
  ],
  'Захват отменён': ['Capture cancelled', 'Захоплення скасовано', '捕获已取消'],
  'Захват уже запущен': ['Capture is already running', 'Захоплення вже запущено', '捕获已在运行'],
  // main/budget
  'Достигнут лимит ${perSessionUsd} на сессию': [
    'Limit of ${perSessionUsd} per session reached',
    'Досягнуто ліміту ${perSessionUsd} на сесію',
    '已达到每次会话 ${perSessionUsd} 的上限'
  ],
  'Достигнут лимит ${perDayUsd} в день': ['Limit of ${perDayUsd} per day reached', 'Досягнуто ліміту ${perDayUsd} на день', '已达到每天 ${perDayUsd} 的上限'],
  // main/context
  'Файл больше 15 МБ': ['The file is larger than 15 MB', 'Файл більший за 15 МБ', '文件大于 15 MB'],
  'Файл пустой': ['The file is empty', 'Файл порожній', '文件为空'],
  'Не удалось прочитать файл: его удалили или переместили, он занят другой программой или к нему нет доступа.': [
    'Could not read the file: it was deleted or moved, is in use by another program, or access to it is denied.',
    'Не вдалося прочитати файл: його видалили або перемістили, він зайнятий іншою програмою або до нього немає доступу.',
    '无法读取文件：文件已被删除或移动、正被其他程序占用，或没有访问权限。'
  ],
  'В документе нет текста': ['The document has no text', 'У документі немає тексту', '文档中没有文字'],
  'В документе нет текста. Если текст в нём на картинках, распознайте его в другой программе и добавьте кнопкой «Вставить текст».': [
    'The document has no text. If its text is in pictures, recognize it in another program and add it with the “Paste text” button.',
    'У документі немає тексту. Якщо текст у ньому на зображеннях, розпізнайте його в іншій програмі й додайте кнопкою «Вставити текст».',
    '文档中没有文字。如果文字在图片中，请用其他程序识别后通过“粘贴文本”按钮添加。'
  ],
  'В документе нет текста: похоже, это скан. Распознайте его в программе с OCR и импортируйте результат или добавьте текст кнопкой «Вставить текст».': [
    'The document has no text: it looks like a scan. Recognize it in a program with OCR and import the result, or add the text with the “Paste text” button.',
    'У документі немає тексту: схоже, це скан. Розпізнайте його в програмі з OCR та імпортуйте результат або додайте текст кнопкою «Вставити текст».',
    '文档中没有文字，看起来是扫描件。请用带 OCR 的程序识别后再导入结果，或通过“粘贴文本”按钮添加文字。'
  ],
  'Страницы без текста пропущены: {list}. Если это сканы, распознайте их в программе с OCR.': [
    'Pages without text were skipped: {list}. If they are scans, recognize them in a program with OCR.',
    'Сторінки без тексту пропущено: {list}. Якщо це скани, розпізнайте їх у програмі з OCR.',
    '已跳过没有文字的页面：{list}。如果是扫描页，请用带 OCR 的程序识别。'
  ],
  'Документ защищён паролем. Откройте его, сохраните копию без пароля и импортируйте её.': [
    'The document is protected with a password. Open it, save a copy without the password and import that copy.',
    'Документ захищено паролем. Відкрийте його, збережіть копію без пароля та імпортуйте її.',
    '文档受密码保护。请打开文档，另存为无密码的副本后再导入。'
  ],
  'Это документ с паролем или в старом формате DOC. Откройте его, сохраните как DOCX без пароля и импортируйте снова.': [
    'This document has a password or is in the old DOC format. Open it, save it as DOCX without a password and import it again.',
    'Це документ із паролем або в старому форматі DOC. Відкрийте його, збережіть як DOCX без пароля та імпортуйте знову.',
    '该文档带有密码或是旧的 DOC 格式。请打开后另存为无密码的 DOCX，然后重新导入。'
  ],
  'В документе слишком много текста (больше {n} млн символов). Разделите его на части или импортируйте только нужное.': [
    'The document has too much text (more than {n} million characters). Split it into parts or import only what you need.',
    'У документі забагато тексту (понад {n} млн символів). Розділіть його на частини або імпортуйте лише потрібне.',
    '文档文字过多（超过 {n} 百万字符）。请拆分文档或只导入需要的部分。'
  ],
  'Для разбора документа нужно слишком много памяти. Сохраните его заново, разделите на части или добавьте текст кнопкой «Вставить текст».': [
    'Reading the document takes too much memory. Save it again, split it into parts or add the text with the “Paste text” button.',
    'Для розбору документа потрібно забагато пам’яті. Збережіть його заново, розділіть на частини або додайте текст кнопкою «Вставити текст».',
    '解析该文档需要过多内存。请重新保存、拆分文档，或通过“粘贴文本”按钮添加文字。'
  ],
  'Документ разбирается слишком долго, импорт остановлен. Сохраните его заново, разделите на части или добавьте текст кнопкой «Вставить текст».': [
    'Reading the document takes too long, so the import was stopped. Save it again, split it into parts or add the text with the “Paste text” button.',
    'Документ розбирається надто довго, імпорт зупинено. Збережіть його заново, розділіть на частини або додайте текст кнопкою «Вставити текст».',
    '解析文档耗时过长，导入已停止。请重新保存、拆分文档，或通过“粘贴文本”按钮添加文字。'
  ],
  'При разборе документа произошёл сбой. Попробуйте ещё раз, сохраните документ заново или добавьте текст кнопкой «Вставить текст».': [
    'Something failed while reading the document. Try again, save the document again or add the text with the “Paste text” button.',
    'Під час розбору документа стався збій. Спробуйте ще раз, збережіть документ заново або додайте текст кнопкою «Вставити текст».',
    '解析文档时出错。请重试、重新保存文档，或通过“粘贴文本”按钮添加文字。'
  ],
  'Файл повреждён или это не PDF. Откройте его в программе просмотра и сохраните заново.': [
    'The file is damaged or is not a PDF. Open it in a viewer and save it again.',
    'Файл пошкоджено або це не PDF. Відкрийте його в програмі перегляду та збережіть заново.',
    '文件已损坏或不是 PDF。请在阅读器中打开并重新保存。'
  ],
  'Файл повреждён или это не DOCX. Откройте его в Word и сохраните заново.': [
    'The file is damaged or is not a DOCX. Open it in Word and save it again.',
    'Файл пошкоджено або це не DOCX. Відкрийте його у Word і збережіть заново.',
    '文件已损坏或不是 DOCX。请用 Word 打开并重新保存。'
  ],
  'Формат {ext} не поддерживается — используйте PDF, DOCX, TXT или MD': [
    'Format {ext} is not supported — use PDF, DOCX, TXT or MD',
    'Формат {ext} не підтримується — використовуйте PDF, DOCX, TXT або MD',
    '不支持 {ext} 格式 — 请使用 PDF、DOCX、TXT 或 MD'
  ],
  'Файлы без расширения не поддерживаются — используйте PDF, DOCX, TXT или MD': [
    'Files without an extension are not supported — use PDF, DOCX, TXT or MD',
    'Файли без розширення не підтримуються — використовуйте PDF, DOCX, TXT або MD',
    '不支持无扩展名的文件 — 请使用 PDF、DOCX、TXT 或 MD'
  ],
  '## Страница {i}\n{v}': ['## Page {i}\n{v}', '## Сторінка {i}\n{v}', '## 第 {i} 页\n{v}'],
  // main
  'Быстрый ответ': ['Quick answer', 'Швидка відповідь', '快速回答'],
  'Подробный ответ': ['Detailed answer', 'Детальна відповідь', '详细回答'],
  Изображения: ['Vision', 'Зображення', '图像'],
  'Хранилище ключей (DPAPI)': ['Key storage (DPAPI)', 'Сховище ключів (DPAPI)', '密钥存储（DPAPI）'],
  'Ключи шифруются системой Windows под вашей учётной записью': [
    'Keys are encrypted by Windows under your user account',
    'Ключі шифруються системою Windows під вашим обліковим записом',
    '密钥由 Windows 使用您的用户帐户加密'
  ],
  'Шифрование недоступно — ключи не сохраняются': [
    'Encryption unavailable — keys are not saved',
    'Шифрування недоступне — ключі не зберігаються',
    '加密不可用 — 密钥不会被保存'
  ],
  'Распознавание речи': ['Speech recognition', 'Розпізнавання мовлення', '语音识别'],
  'Не установлено — откройте «Речь и звук» → «Установить»': [
    'Not installed — open «Speech & audio» → «Install»',
    'Не встановлено — відкрийте «Мовлення і звук» → «Встановити»',
    '未安装 — 打开“语音与音频”→“安装”'
  ],
  'whisper {model} запущен локально, последняя задержка {ms} мс': [
    'whisper {model} running locally, last latency {ms} ms',
    'whisper {model} запущено локально, остання затримка {ms} мс',
    'whisper {model} 在本地运行，最近延迟 {ms} 毫秒'
  ],
  'whisper {model} запущен локально': ['whisper {model} running locally', 'whisper {model} запущено локально', 'whisper {model} 在本地运行'],
  'не запускается': ['does not start', 'не запускається', '无法启动'],
  'Модель не выбрана': ['No model selected', 'Модель не вибрано', '未选择模型'],
  '{label} · {model} — соединение {ms} мс': [
    '{label} · {model} — connected in {ms} ms',
    '{label} · {model} — з’єднання {ms} мс',
    '{label} · {model} — 连接 {ms} 毫秒'
  ],
  локально: ['local', 'локально', '本地'],
  'Горячие клавиши': ['Shortcuts', 'Гарячі клавіші', '快捷键'],
  'Конфликты: {v}': ['Conflicts: {v}', 'Конфлікти: {v}', '冲突：{v}'],
  'Все сочетания зарегистрированы, конфликтов нет': [
    'All shortcuts registered, no conflicts',
    'Усі сполучення зареєстровано, конфліктів немає',
    '所有快捷键均已注册，无冲突'
  ],
  'Защита окна подсказок от захвата': ['Hide the hints window from capture', 'Захист вікна підказок від захоплення', '提示窗口防捕获保护'],
  'Нужна Windows 10 2004 или новее': ['Requires Windows 10 2004 or newer', 'Потрібна Windows 10 2004 або новіша', '需要 Windows 10 2004 或更高版本'],
  'Офлайн-режим': ['Offline mode', 'Офлайн-режим', '离线模式'],
  'Внешний запрос НЕ заблокирован': ['An external request was NOT blocked', 'Зовнішній запит НЕ заблоковано', '外部请求未被阻止'],
  'Внешние адреса заблокированы на уровне приложения': [
    'External addresses are blocked by the app',
    'Зовнішні адреси заблоковано на рівні застосунку',
    '外部地址已在应用层面被阻止'
  ],
  'Выключен: разрешены запросы к выбранным провайдерам': [
    'Off: requests to the selected providers are allowed',
    'Вимкнено: дозволено запити до вибраних провайдерів',
    '已关闭：允许向所选提供商发送请求'
  ],
  'Локальный OCR': ['Local OCR', 'Локальний OCR', '本地 OCR'],
  'Установлен (eng, rus, ukr)': ['Installed (eng, rus, ukr)', 'Встановлено (eng, rus, ukr)', '已安装（eng、rus、ukr）'],
  'Не установлен — нужен только для моделей без vision': [
    'Not installed — only needed for models without vision',
    'Не встановлено — потрібен лише для моделей без vision',
    '未安装 — 仅不支持视觉的模型需要'
  ],
  'Локальная база': ['Local database', 'Локальна база', '本地数据库'],
  'Целостность в порядке': ['Integrity OK', 'Цілісність у порядку', '完整性正常'],
  'Проблема: {integrity}': ['Problem: {integrity}', 'Проблема: {integrity}', '问题：{integrity}'],
  Тезисы: ['Talking points', 'Тези', '要点'],
  Подробно: ['Deep dive', 'Детально', '详细'],
  Экран: ['Screen', 'Екран', '屏幕'],
  'Сессия не найдена': ['Session not found', 'Сесію не знайдено', '未找到会话'],
  Сессия: ['Session', 'Сесія', '会话'],
  'Начало: {v}': ['Started: {v}', 'Початок: {v}', '开始时间：{v}'],
  '## Вопросы и ответы': ['## Questions and answers', '## Питання та відповіді', '## 问题与回答'],
  '{ms} мс': ['{ms} ms', '{ms} мс', '{ms} 毫秒'],
  '## Транскрипт': ['## Transcript', '## Транскрипт', '## 转录'],
  Я: ['Me', 'Я', '我'],
  Основной: ['Main', 'Основний', '主要'],
  облако: ['cloud', 'хмара', '云端'],
  'не проверено': ['not tested', 'не перевірено', '未检查'],
  'последний запрос с ошибкой': ['last request failed', 'останній запит з помилкою', '上次请求出错'],
  'модель не выбрана': ['no model selected', 'модель не вибрано', '未选择模型'],
  'проверка не пройдена': ['check failed', 'перевірку не пройдено', '检查未通过'],
  'только локальный OCR': ['local OCR only', 'лише локальний OCR', '仅本地 OCR'],
  'выкл.': ['off', 'вимк.', '关闭'],
  'офлайн-режим: внешние вызовы заблокированы': [
    'offline mode: external calls blocked',
    'офлайн-режим: зовнішні виклики заблоковано',
    '离线模式：外部调用已阻止'
  ],
  онлайн: ['online', 'онлайн', '在线'],
  'не поддерживается этой версией Windows': ['not supported by this version of Windows', 'не підтримується цією версією Windows', '此 Windows 版本不支持'],
  'флаг установлен — работает не со всеми программами захвата, проверьте у получателя': [
    'flag set — not every capture tool honours it, check on the receiving side',
    'прапорець встановлено — працює не з усіма програмами захоплення, перевірте в отримувача',
    '标志已设置 — 并非所有捕获程序都遵守它，请在接收端确认'
  ],
  'включится при показе подсказок': ['turns on when the hints are shown', 'увімкнеться, коли з’являться підказки', '显示提示时启用'],
  скрыт: ['hidden', 'приховано', '已隐藏'],
  развёрнут: ['expanded', 'розгорнуто', '展开'],
  компактный: ['compact', 'компактний', '紧凑'],
  'Свёрнуто в трей. Нажмите значок, чтобы открыть.': [
    'Minimized to the tray. Click the icon to open.',
    'Згорнуто в трей. Натисніть значок, щоб відкрити.',
    '已最小化到托盘。点击图标即可打开。'
  ],
  '{accel} ({action}) занято другой программой': [
    '{accel} ({action}) is taken by another app',
    '{accel} ({action}) зайняте іншою програмою',
    '{accel}（{action}）已被其他程序占用'
  ],
  '{accel} ({action}) — некорректное сочетание': [
    '{accel} ({action}) — invalid shortcut',
    '{accel} ({action}) — некоректне сполучення',
    '{accel}（{action}）— 无效的组合键'
  ],
  'Снимки экрана выключены — разрешите их в «Настройки → Приватность»': [
    'Screenshots are off — allow them in «Settings → Privacy»',
    'Знімки екрана вимкнено — дозвольте їх у «Налаштування → Приватність»',
    '屏幕截图已关闭 — 请在“设置 → 隐私”中允许'
  ],
  'Не удалось получить изображение экрана': ['Could not capture the screen', 'Не вдалося отримати зображення екрана', '无法获取屏幕图像'],
  'Модель без vision — использован локальный OCR (качество зависит от чёткости текста)': [
    'Model has no vision — local OCR was used (quality depends on how sharp the text is)',
    'Модель без vision — використано локальний OCR (якість залежить від чіткості тексту)',
    '模型不支持视觉 — 已使用本地 OCR（质量取决于文字清晰度）'
  ],
  '(OCR не нашёл текста)': ['(OCR found no text)', '(OCR не знайшов тексту)', '（OCR 未找到文字）'],
  'Снимок не отправлен: {v}': ['Screenshot not sent: {v}', 'Знімок не надіслано: {v}', '截图未发送：{v}'],
  'Аудио не покидает компьютер — распознаётся локально (whisper.cpp)': [
    'Audio never leaves the computer — it is transcribed locally (whisper.cpp)',
    'Аудіо не залишає комп’ютер — розпізнається локально (whisper.cpp)',
    '音频不会离开电脑 — 在本地识别（whisper.cpp）'
  ],
  'Снимки экрана — только после вашего выделения и подтверждения': [
    'Screenshots — only after you select an area and confirm',
    'Знімки екрана — лише після вашого виділення і підтвердження',
    '屏幕截图 — 仅在您框选并确认之后'
  ],
  'История сохраняется только на этом компьютере (SQLite)': [
    'History is stored on this computer only (SQLite)',
    'Історія зберігається лише на цьому комп’ютері (SQLite)',
    '历史记录仅保存在此电脑上（SQLite）'
  ],
  'История не сохраняется': ['History is not saved', 'Історія не зберігається', '不保存历史记录'],
  'Capri CoPilot — слушает': ['Capri CoPilot — listening', 'Capri CoPilot — слухає', 'Capri CoPilot — 正在聆听'],
  'Capri CoPilot — пауза': ['Capri CoPilot — paused', 'Capri CoPilot — пауза', 'Capri CoPilot — 已暂停'],
  'Открыть Capri CoPilot': ['Open Capri CoPilot', 'Відкрити Capri CoPilot', '打开 Capri CoPilot'],
  'Показать/скрыть подсказки': ['Show/hide hints', 'Показати/сховати підказки', '显示/隐藏提示'],
  Пауза: ['Pause', 'Пауза', '暂停'],
  Продолжить: ['Continue', 'Продовжити', '继续'],
  'Начать сессию': ['Start session', 'Почати сесію', '开始会话'],
  'Завершить сессию': ['End session', 'Завершити сесію', '结束会话'],
  'Аварийная остановка': ['Emergency stop', 'Аварійна зупинка', '紧急停止'],
  Выход: ['Quit', 'Вихід', '退出'],
  'Недопустимое окно захвата': ['Invalid capture window', 'Неприпустиме вікно захоплення', '无效的捕获窗口'],
  'загрузка {name}: {v}%': ['downloading {name}: {v}%', 'завантаження {name}: {v}%', '正在下载 {name}：{v}%'],
  'не установлено': ['not installed', 'не встановлено', '未安装'],
  'whisper {model} · локально · {ms} мс': ['whisper {model} · local · {ms} ms', 'whisper {model} · локально · {ms} мс', 'whisper {model} · 本地 · {ms} 毫秒'],
  'whisper {model} · локально': ['whisper {model} · local', 'whisper {model} · локально', 'whisper {model} · 本地'],
  'whisper {model} · установлен': ['whisper {model} · installed', 'whisper {model} · встановлено', 'whisper {model} · 已安装'],
  'Прошлая сессия завершилась аварийно — её транскрипт сохранён в «Истории».': [
    'The previous session ended unexpectedly — its transcript is saved in «History».',
    'Минула сесія завершилася аварійно — її транскрипт збережено в «Історії».',
    '上次会话异常结束 — 其转录已保存在“历史记录”中。'
  ],
  // main/net
  'Некорректный адрес': ['Invalid address', 'Некоректна адреса', '地址无效'],
  'Схема {protocol} запрещена': ['The {protocol} scheme is not allowed', 'Схему {protocol} заборонено', '不允许使用 {protocol} 协议'],
  'Логин и пароль в адресе запрещены — используйте поле ключа': [
    'A login and password in the URL are not allowed — use the key field',
    'Логін і пароль в адресі заборонено — використовуйте поле ключа',
    '地址中不允许包含用户名和密码 — 请使用密钥字段'
  ],
  'Незащищённый HTTP вне localhost: ключ и данные идут открытым текстом': [
    'Plain HTTP outside localhost: the key and data travel unencrypted',
    'Незахищений HTTP поза localhost: ключ і дані передаються відкритим текстом',
    'localhost 之外的未加密 HTTP：密钥和数据以明文传输'
  ],
  'Заблокировано офлайн-режимом': ['Blocked by offline mode', 'Заблоковано офлайн-режимом', '已被离线模式阻止'],
  'Адрес запрещён политикой приложения': ['Address blocked by the app policy', 'Адресу заборонено політикою застосунку', '地址被应用策略禁止'],
  // main/providers
  'Модель отказалась отвечать (refusal)': ['The model refused to answer (refusal)', 'Модель відмовилася відповідати (refusal)', '模型拒绝回答（refusal）'],
  'Проверьте API-ключ': ['Check the API key', 'Перевірте API-ключ', '请检查 API 密钥'],
  'Закончился баланс или лимит у провайдера': [
    'Out of balance or quota at the provider',
    'Закінчився баланс або ліміт у провайдера',
    '提供商的余额或额度已用完'
  ],
  'Слишком много запросов — провайдер просит подождать': [
    'Too many requests — the provider asks to wait',
    'Забагато запитів — провайдер просить зачекати',
    '请求过多 — 提供商要求稍候'
  ],
  'Сбой на стороне провайдера': ['Provider-side failure', 'Збій на боці провайдера', '提供商端故障'],
  'Провайдер не ответил вовремя': ['The provider did not respond in time', 'Провайдер не відповів вчасно', '提供商未及时响应'],
  'Сеть недоступна': ['Network unavailable', 'Мережа недоступна', '网络不可用'],
  'Достигнут лимит бюджета': ['Budget limit reached', 'Досягнуто ліміту бюджету', '已达到预算上限'],
  'Провайдер отклонил запрос': ['The provider rejected the request', 'Провайдер відхилив запит', '提供商拒绝了请求'],
  'Модель или адрес не найдены': ['Model or address not found', 'Модель або адресу не знайдено', '未找到模型或地址'],
  Отменено: ['Cancelled', 'Скасовано', '已取消'],
  'Функция не поддерживается моделью': ['Not supported by the model', 'Функція не підтримується моделлю', '模型不支持此功能'],
  'Распознавание речи недоступно': ['Speech recognition unavailable', 'Розпізнавання мовлення недоступне', '语音识别不可用'],
  'Устройство недоступно': ['Device unavailable', 'Пристрій недоступний', '设备不可用'],
  'Неизвестная ошибка': ['Unknown error', 'Невідома помилка', '未知错误'],
  'Текст и изображения. Данные уходят в OpenAI.': [
    'Text and images. Data goes to OpenAI.',
    'Текст і зображення. Дані надсилаються в OpenAI.',
    '文本和图像。数据发送至 OpenAI。'
  ],
  'Текст и изображения. Аудио не отправляется — только распознанный текст.': [
    'Text and images. No audio is sent — only the transcribed text.',
    'Текст і зображення. Аудіо не надсилається — лише розпізнаний текст.',
    '文本和图像。不发送音频 — 仅发送识别出的文字。'
  ],
  'Текст и изображения. Данные уходят в Google.': [
    'Text and images. Data goes to Google.',
    'Текст і зображення. Дані надсилаються в Google.',
    '文本和图像。数据发送至 Google。'
  ],
  'Шлюз — отдельный получатель данных: он пересылает запрос выбранной модели.': [
    'A gateway is a separate data recipient: it forwards the request to the chosen model.',
    'Шлюз — окремий отримувач даних: він пересилає запит вибраній моделі.',
    '网关是独立的数据接收方：它会把请求转发给所选模型。'
  ],
  'Ollama (локально)': ['Ollama (local)', 'Ollama (локально)', 'Ollama（本地）'],
  'Полностью на этом компьютере. Работает офлайн.': [
    'Fully on this computer. Works offline.',
    'Повністю на цьому комп’ютері. Працює офлайн.',
    '完全在此电脑上运行。可离线使用。'
  ],
  'LM Studio (локально)': ['LM Studio (local)', 'LM Studio (локально)', 'LM Studio（本地）'],
  'Локальный OpenAI-совместимый сервер.': ['Local OpenAI-compatible server.', 'Локальний OpenAI-сумісний сервер.', '本地 OpenAI 兼容服务器。'],
  'Свой endpoint (OpenAI-compatible)': ['Custom endpoint (OpenAI-compatible)', 'Свій endpoint (OpenAI-compatible)', '自定义端点（OpenAI 兼容）'],
  'vLLM, LiteLLM и любой совместимый сервер. Проверьте, кому уходят данные.': [
    'vLLM, LiteLLM or any compatible server. Check who receives your data.',
    'vLLM, LiteLLM і будь-який сумісний сервер. Перевірте, кому йдуть дані.',
    'vLLM、LiteLLM 及任何兼容服务器。请确认数据发往何处。'
  ],
  'Провайдер не найден': ['Provider not found', 'Провайдера не знайдено', '未找到提供商'],
  'Модель без поддержки изображений — для экрана будет OCR': [
    'The model does not support images — OCR will be used for the screen',
    'Модель без підтримки зображень — для екрана буде OCR',
    '模型不支持图像 — 屏幕内容将使用 OCR'
  ],
  'Модель не распознала тестовое изображение («{v}»)': [
    'The model did not recognize the test image (“{v}”)',
    'Модель не розпізнала тестове зображення («{v}»)',
    '模型未能识别测试图像（“{v}”）'
  ],
  'нет ответа за {timeoutMs} мс': ['no response within {timeoutMs} ms', 'немає відповіді за {timeoutMs} мс', '{timeoutMs} 毫秒内无响应'],
  'ответ замер на {idleMs} мс': ['the response stalled for {idleMs} ms', 'відповідь завмерла на {idleMs} мс', '响应停滞了 {idleMs} 毫秒'],
  'оборвано после начала ответа: {v}': ['cut off after the response started: {v}', 'обірвано після початку відповіді: {v}', '回答开始后中断：{v}'],
  // main/screen
  'OCR-данные {l}: HTTP {status}': ['OCR data {l}: HTTP {status}', 'OCR-дані {l}: HTTP {status}', 'OCR 数据 {l}：HTTP {status}'],
  'OCR-данные {l}: контрольная сумма не совпала — файл не сохранён': [
    'OCR data {l}: checksum mismatch — the file was not saved',
    'OCR-дані {l}: контрольна сума не збіглася — файл не збережено',
    'OCR 数据 {l}：校验和不匹配 — 文件未保存'
  ],
  'OCR не установлен — скачайте языковые данные в «Диагностике»': [
    'OCR is not installed — download the language data in «Diagnostics»',
    'OCR не встановлено — завантажте мовні дані в «Діагностиці»',
    '未安装 OCR — 请在“诊断”中下载语言数据'
  ],
  // main/session
  'Модель вернула пустой ответ': ['The model returned an empty answer', 'Модель повернула порожню відповідь', '模型返回了空回答'],
  'лимит мог уйти на размышления — повторите или выберите другую модель': [
    'the limit may have gone on thinking — try again or choose another model',
    'ліміт міг піти на міркування — повторіть або виберіть іншу модель',
    '额度可能已被思考过程用完 — 请重试或选择其他模型'
  ],
  'Отправка в облако не разрешена': ['Sending to the cloud is not allowed', 'Надсилання в хмару не дозволено', '不允许发送到云端'],
  'включите её в «Приватность» или выберите локальную модель': [
    'enable it in «Privacy» or choose a local model',
    'увімкніть його в «Приватність» або виберіть локальну модель',
    '请在“隐私”中开启，或选择本地模型'
  ],
  'Продолжена прошлая сессия — контекст восстановлен.': [
    'Previous session continued — context restored.',
    'Продовжено минулу сесію — контекст відновлено.',
    '已继续上次会话 — 上下文已恢复。'
  ],
  'Объясни условие': ['Explain the task', 'Поясни умову', '解释题目'],
  'Предложи подход': ['Suggest an approach', 'Запропонуй підхід', '提出思路'],
  'Разбери код': ['Review the code', 'Розбери код', '分析代码'],
  '[Экран] {v}': ['[Screen] {v}', '[Екран] {v}', '[屏幕] {v}'],
  'Пока нечего отвечать — вопрос не распознан': [
    'Nothing to answer yet — no question recognized',
    'Поки нема на що відповідати — питання не розпізнано',
    '暂无可回答的内容 — 未识别到问题'
  ],
  'Модель для изображений не выбрана': ['No model selected for images', 'Модель для зображень не вибрано', '未选择图像模型'],
  'Не выбрана модель для ответов — откройте «Провайдеры»': [
    'No answer model selected — open «Providers»',
    'Не вибрано модель для відповідей — відкрийте «Провайдери»',
    '未选择回答模型 — 请打开“提供商”'
  ],
  'Офлайн-режим: эта модель работает в облаке': [
    'Offline mode: this model runs in the cloud',
    'Офлайн-режим: ця модель працює в хмарі',
    '离线模式：此模型在云端运行'
  ],
  'Лимит запросов приложения — подождите или увеличьте лимит': [
    'App request limit — wait or raise the limit',
    'Ліміт запитів застосунку — зачекайте або збільште ліміт',
    '应用请求上限 — 请稍候或提高上限'
  ],
  '{label}: {message}. Переключено на {label2} — вы разрешили его как запасной.': [
    '{label}: {message}. Switched to {label2} — you allowed it as a fallback.',
    '{label}: {message}. Перемкнуто на {label2} — ви дозволили його як запасний.',
    '{label}：{message}。已切换到 {label2} — 您已允许将其作为备用。'
  ],
  // main/storage
  'Системное шифрование (DPAPI) недоступно — ключ не сохранён': [
    'System encryption (DPAPI) is unavailable — the key was not saved',
    'Системне шифрування (DPAPI) недоступне — ключ не збережено',
    '系统加密（DPAPI）不可用 — 密钥未保存'
  ],
  // main/windows
  'Capri CoPilot — подсказки': ['Capri CoPilot — hints', 'Capri CoPilot — підказки', 'Capri CoPilot — 提示'],
  // renderer/dashboard
  Главная: ['Home', 'Головна', '主页'],
  История: ['History', 'Історія', '历史记录'],
  Настройки: ['Settings', 'Налаштування', '设置'],
  офлайн: ['offline', 'офлайн', '离线'],
  'Удалить все сессии, транскрипты и журнал без возможности восстановления?': [
    'Delete all sessions, transcripts and the log permanently?',
    'Видалити всі сесії, транскрипти й журнал без можливості відновлення?',
    '永久删除所有会话、转录和日志？此操作无法恢复。'
  ],
  'Вся история удалена с этого компьютера.': [
    'All history was deleted from this computer.',
    'Усю історію видалено з цього комп’ютера.',
    '此电脑上的所有历史记录已删除。'
  ],
  'Да, удалить всё': ['Yes, delete everything', 'Так, видалити все', '是，全部删除'],
  Отмена: ['Cancel', 'Скасувати', '取消'],
  'Удалить всё': ['Delete all', 'Видалити все', '全部删除'],
  'Поиск по названию и транскрипту': ['Search titles and transcripts', 'Пошук за назвою і транскриптом', '按标题和转录搜索'],
  прервана: ['interrupted', 'перервана', '已中断'],
  'Ничего не найдено': ['Nothing found', 'Нічого не знайдено', '未找到任何内容'],
  'Выберите сессию в списке.': ['Pick a session from the list.', 'Виберіть сесію зі списку.', '请从列表中选择一个会话。'],
  'Экспортировано в Markdown': ['Exported to Markdown', 'Експортовано в Markdown', '已导出为 Markdown'],
  'Экспорт .md': ['Export .md', 'Експорт .md', '导出 .md'],
  'Экспортировано в JSON': ['Exported to JSON', 'Експортовано в JSON', '已导出为 JSON'],
  Удалить: ['Delete', 'Видалити', '删除'],
  Транскрипт: ['Transcript', 'Транскрипт', '转录'],
  'Сессия идёт': ['Session in progress', 'Сесія триває', '会话进行中'],
  'Открыть сессию': ['Open session', 'Відкрити сесію', '打开会话'],
  Завершить: ['Stop', 'Завершити', '结束'],
  '{title} · {segments} реплик': ['{title} · {segments} lines', '{title} · {segments} реплік', '{title} · {segments} 条发言'],
  'Продолжить прошлую сессию': ['Continue previous session', 'Продовжити минулу сесію', '继续上次会话'],
  'Распознавание речи не установлено.': ['Speech recognition is not installed.', 'Розпізнавання мови не встановлено.', '未安装语音识别。'],
  Установить: ['Install', 'Встановити', '安装'],
  '— или задавайте вопросы текстом.': ['— or type your questions.', '— або ставте питання текстом.', '— 或者输入文字提问。'],
  'Не выбрана модель для ответов.': ['No answer model selected.', 'Не вибрано модель для відповідей.', '未选择回答模型。'],
  'Подключить провайдера': ['Connect a provider', 'Підключити провайдера', '连接提供商'],
  Микрофон: ['Microphone', 'Мікрофон', '麦克风'],
  Распознавание: ['Speech recognition', 'Розпізнавання', '语音识别'],
  'Модель ответов': ['Answer model', 'Модель відповідей', '回答模型'],
  Оверлей: ['Overlay', 'Оверлей', '悬浮窗'],
  'Защита экрана': ['Capture protection', 'Захист екрана', '防截屏保护'],
  Сеть: ['Network', 'Мережа', '网络'],
  'Что уходит провайдеру': ['What is sent to the provider', 'Що йде провайдеру', '发送给提供商的内容'],
  'на этом ПК': ['on this PC', 'на цьому ПК', '在此电脑上'],
  'Провайдер не выбран — никуда.': ['No provider selected — nowhere.', 'Провайдера не вибрано — нікуди.', '未选择提供商 — 不发送到任何地方。'],
  'Ответить сейчас': ['Answer now', 'Відповісти зараз', '立即回答'],
  'Пауза / продолжить': ['Pause / continue', 'Пауза / продовжити', '暂停 / 继续'],
  'Снимок области экрана': ['Capture screen region', 'Знімок області екрана', '屏幕区域截图'],
  'Развернуть / подробно': ['Expand / details', 'Розгорнути / детально', '展开 / 详细'],
  'Последние сессии': ['Recent sessions', 'Останні сесії', '最近的会话'],
  'Вся история →': ['All history →', 'Уся історія →', '全部历史记录 →'],
  '{questions} вопр.': ['{questions} q.', '{questions} пит.', '{questions} 个问题'],
  'Пока нет.': ['None yet.', 'Поки немає.', '暂无。'],
  'Сохранение истории выключено.': ['History saving is off.', 'Збереження історії вимкнено.', '历史记录保存已关闭。'],
  ' · первый токен {v} с': [' · first token {v} s', ' · перший токен {v} с', ' · 首个 token {v} 秒'],
  'Цена неизвестна': ['Price unknown', 'Ціна невідома', '价格未知'],
  ' · локально, бесплатно': [' · local, free', ' · локально, безкоштовно', ' · 本地，免费'],
  ' · токены оценочно': [' · tokens estimated', ' · токени оцінено приблизно', ' · token 数为估算'],
  Подробнее: ['Deep dive', 'Детальніше', '详细'],
  'Следующий вопрос': ['Next question', 'Наступне питання', '下一个问题'],
  'Снимок экрана': ['Screenshot', 'Знімок екрана', '屏幕截图'],
  'Сессия не запущена': ['No active session', 'Сесію не запущено', '会话未开始'],
  'локально · последние {contextWindowMin} мин идут в контекст': [
    'local · the last {contextWindowMin} min go into context',
    'локально · останні {contextWindowMin} хв ідуть у контекст',
    '本地 · 最近 {contextWindowMin} 分钟进入上下文'
  ],
  'Пауза.': ['Paused.', 'Пауза.', '已暂停。'],
  'Здесь появится распознанная речь.': ['Recognized speech will appear here.', 'Тут з’явиться розпізнане мовлення.', '识别出的语音将显示在这里。'],
  'Задать вопрос текстом': ['Type a question', 'Поставити питання текстом', '输入文字提问'],
  Отправить: ['Send', 'Надіслати', '发送'],
  '{budgetBlocked}. Новые платные запросы остановлены до вашего решения.': [
    '{budgetBlocked}. New paid requests are stopped until you decide.',
    '{budgetBlocked}. Нові платні запити зупинено до вашого рішення.',
    '{budgetBlocked}。新的付费请求已暂停，等待您的决定。'
  ],
  'Продолжить сверх лимита': ['Continue over the limit', 'Продовжити понад ліміт', '超出上限继续'],
  'Возможный вопрос': ['Possible question', 'Можливе питання', '可能的问题'],
  'Новый вопрос': ['New question', 'Нове питання', '新问题'],
  'Ждут вопросы: {n}': ['Questions waiting: {n}', 'Чекають питання: {n}', '等待中的问题：{n}'],
  '— ответить на последний, остальные снять': [
    'to answer the latest one and drop the rest',
    '— відповісти на останнє, решту зняти',
    '— 回答最后一个，其余取消'
  ],
  'Это вопрос': ['It is a question', 'Це питання', '这是问题'],
  Нет: ['No', 'Ні', '否'],
  Вопрос: ['Question', 'Питання', '问题'],
  '· ревизия {revision}': ['· revision {revision}', '· редакція {revision}', '· 第 {revision} 版'],
  вы: ['you', 'ви', '您'],
  'Если распознано неверно': ['If it was misrecognized', 'Якщо розпізнано неправильно', '如果识别有误'],
  Исправить: ['Edit', 'Виправити', '修改'],
  'Ответить на исправленный': ['Answer the edited one', 'Відповісти на виправлене', '回答修改后的问题'],
  'Вопрос распознан. Автоответ выключен —': [
    'Question recognized. Auto answer is off —',
    'Питання розпізнано. Автовідповідь вимкнено —',
    '已识别到问题。自动回答已关闭 —'
  ],
  Ответить: ['Answer', 'Відповісти', '回答'],
  или: ['or', 'або', '或'],
  'Как только прозвучит вопрос — здесь появится ответ.': [
    'As soon as a question is asked, the answer appears here.',
    'Щойно прозвучить питання — тут з’явиться відповідь.',
    '一旦有人提问，答案就会显示在这里。'
  ],
  'Начните сессию или задайте вопрос текстом.': [
    'Start a session or type a question.',
    'Почніть сесію або поставте питання текстом.',
    '开始会话，或输入文字提问。'
  ],
  'Расход сессии: {usd} · запросов {requests}': [
    'Session spending: {usd} · {requests} requests',
    'Витрати сесії: {usd} · запитів {requests}',
    '会话花费：{usd} · 请求 {requests} 次'
  ],
  ' · {unknownPriced} без цены (лимит $ для них не контролируется)': [
    ' · {unknownPriced} without a price ($ limit does not cover them)',
    ' · {unknownPriced} без ціни (ліміт $ для них не контролюється)',
    ' · {unknownPriced} 个无价格（$ 上限对其无效）'
  ],
  'Последние вопросы': ['Recent questions', 'Останні питання', '最近的问题'],
  Язык: ['Language', 'Мова', '语言'],
  Звук: ['Audio', 'Звук', '音频'],
  Модель: ['Model', 'Модель', '模型'],
  Проверка: ['Self-test', 'Перевірка', '检查'],
  Согласие: ['Consent', 'Згода', '同意'],
  'Шаг {v} из {n}': ['Step {v} of {n}', 'Крок {v} з {n}', '第 {v} 步，共 {n} 步'],
  Назад: ['Back', 'Назад', '返回'],
  Пропустить: ['Skip', 'Пропустити', '跳过'],
  Далее: ['Next', 'Далі', '下一步'],
  'Добро пожаловать в Capri CoPilot': ['Welcome to Capri CoPilot', 'Ласкаво просимо до Capri CoPilot', '欢迎使用 Capri CoPilot'],
  'Язык интерфейса': ['Interface language', 'Мова інтерфейсу', '界面语言'],
  'Язык ответов': ['Answer language', 'Мова відповідей', '回答语言'],
  Русский: ['Russian', 'Російська', '俄语'],
  Українська: ['Ukrainian', 'Українська', '乌克兰语'],
  'Язык разговора': ['Conversation language', 'Мова розмови', '对话语言'],
  'Займёт около 3 минут. Любой шаг можно пропустить и настроить позже.': [
    'Takes about 3 minutes. You can skip any step and set it up later.',
    'Займе близько 3 хвилин. Будь-який крок можна пропустити й налаштувати пізніше.',
    '大约需要 3 分钟。任何步骤都可以跳过，稍后再设置。'
  ],
  'Работает локально (whisper.cpp): аудио не покидает компьютер. Нужно один раз скачать движок и модель — размер и проверка контрольной суммы показаны ниже.': [
    'Runs locally (whisper.cpp): audio never leaves the computer. Download the engine and a model once — sizes and checksum verification are shown below.',
    'Працює локально (whisper.cpp): аудіо не залишає комп’ютер. Потрібно один раз завантажити рушій і модель — розмір і перевірку контрольної суми показано нижче.',
    '在本地运行（whisper.cpp）：音频不会离开电脑。需要一次性下载引擎和模型 — 大小和校验和验证如下所示。'
  ],
  'Без распознавания можно вводить вопросы текстом.': [
    'Without recognition you can type questions.',
    'Без розпізнавання можна вводити питання текстом.',
    '没有语音识别也可以输入文字提问。'
  ],
  'Модель для ответов': ['Answer model', 'Модель для відповідей', '回答模型'],
  'Свой ключ (BYOK) или локальная модель. Ollama работает без интернета и без ключа.': [
    'Your own key (BYOK) or a local model. Ollama works offline and without a key.',
    'Свій ключ (BYOK) або локальна модель. Ollama працює без інтернету й без ключа.',
    '使用您自己的密钥（BYOK）或本地模型。Ollama 无需联网，也无需密钥。'
  ],
  'Другой провайдер': ['Another provider', 'Інший провайдер', '其他提供商'],
  'Проверяю текст и изображение…': ['Checking text and image…', 'Перевіряю текст і зображення…', '正在检查文本和图像…'],
  'Проверить соединение': ['Test connection', 'Перевірити з’єднання', '测试连接'],
  'Снимки экрана будут распознаваться локальным OCR. Отдельную vision-модель можно выбрать в настройках.': [
    'Screenshots will be read by local OCR. You can pick a separate vision model in Settings.',
    'Знімки екрана розпізнаватиме локальний OCR. Окрему vision-модель можна вибрати в налаштуваннях.',
    '屏幕截图将由本地 OCR 识别。可以在设置中单独选择视觉模型。'
  ],
  'Проверка за 30 секунд': ['30-second check', 'Перевірка за 30 секунд', '30 秒检查'],
  'Нажмите «Начать» и задайте вопрос вслух, например: «Что такое идемпотентность в REST?» — или введите его. Появится окно подсказок.': [
    'Press “Start” and ask a question out loud, e.g. “What is idempotency in REST?” — or type it. The hints window will appear.',
    'Натисніть «Почати» і поставте питання вголос, наприклад: «Що таке ідемпотентність у REST?» — або введіть його. З’явиться вікно підказок.',
    '点击“开始”并大声提出一个问题，例如：“REST 中的幂等性是什么？”— 或者直接输入。提示窗口会随即出现。'
  ],
  'Идёт проверка… {left} с': ['Checking… {left} s', 'Іде перевірка… {left} с', '正在检查… {left} 秒'],
  Начать: ['Start', 'Почати', '开始'],
  'Распознано: {v}': ['Recognized: {v}', 'Розпізнано: {v}', '已识别：{v}'],
  '{provider} · {model} · первый токен {v} с': [
    '{provider} · {model} · first token {v} s',
    '{provider} · {model} · перший токен {v} с',
    '{provider} · {model} · 首个 token {v} 秒'
  ],
  'Последнее: согласие и честность': ['Last step: consent and honesty', 'Останнє: згода і чесність', '最后一步：同意与诚信'],
  'Сохранять историю сессий на этом компьютере': [
    'Keep session history on this computer',
    'Зберігати історію сесій на цьому комп’ютері',
    '在此电脑上保存会话历史'
  ],
  'Можно удалить в любой момент. Без истории нет восстановления после сбоя.': [
    'You can delete it any time. Without history there is no recovery after a crash.',
    'Можна видалити будь-коли. Без історії немає відновлення після збою.',
    '可随时删除。没有历史记录就无法在崩溃后恢复。'
  ],
  'Разрешить снимки экрана по моей команде': ['Allow screenshots on my command', 'Дозволити знімки екрана за моєю командою', '允许按我的指令截屏'],
  'Разрешить отправку в облачную модель': ['Allow sending to a cloud model', 'Дозволити надсилання в хмарну модель', '允许发送到云端模型'],
  'Нужно, только если модель для ответов — не на этом компьютере. Уходит вопрос, недавний транскрипт и подходящие фрагменты документов.': [
    'Needed only if the answer model is not on this computer. The question, recent transcript and relevant document chunks are sent.',
    'Потрібно, лише якщо модель для відповідей не на цьому комп’ютері. Надсилаються питання, недавній транскрипт і доречні фрагменти документів.',
    '仅当回答模型不在此电脑上时需要。发送的内容包括问题、最近的转录和相关文档片段。'
  ],
  'Я понимаю и буду сообщать участникам о записи и AI-обработке': [
    'I understand and will tell participants about recording and AI processing',
    'Я розумію і повідомлятиму учасникам про запис і AI-обробку',
    '我明白，并会告知参与者录音和 AI 处理的情况'
  ],
  'Настройка заняла {v} мин.': ['Setup took {v} min.', 'Налаштування зайняло {v} хв.', '设置用时 {v} 分钟。'],
  Готово: ['Done', 'Готово', '完成'],
  'Максимально коротко': ['As short as possible', 'Максимально коротко', '尽量简短'],
  Естественно: ['Natural', 'Природно', '自然'],
  Академично: ['Academic', 'Академічно', '学术'],
  'Стиль подачи': ['Delivery style', 'Стиль подачі', '表达风格'],
  Сохранить: ['Save', 'Зберегти', '保存'],
  Сохранено: ['Saved', 'Збережено', '已保存'],
  'Вставить текст': ['Paste text', 'Вставити текст', '粘贴文本'],
  Добавить: ['Add', 'Додати', '添加'],
  // renderer/dashboard/settings
  'Быстрый (процессор)': ['Fast (CPU)', 'Швидка (процесор)', '快速（CPU）'],
  '≈160 МБ': ['≈160 MB', '≈160 МБ', '≈160 MB'],
  '≈1 с на фразу на CPU. Подходит всем.': [
    '≈1 s per phrase on CPU. Works for everyone.',
    '≈1 с на фразу на CPU. Підходить усім.',
    'CPU 上每句约 1 秒。适合所有人。'
  ],
  'Точнее (процессор)': ['More accurate (CPU)', 'Точніша (процесор)', '更准确（CPU）'],
  '≈500 МБ': ['≈500 MB', '≈500 МБ', '≈500 MB'],
  '≈2 с на фразу — медленнее, но лучше на акцентах.': [
    '≈2 s per phrase — slower, but better with accents.',
    '≈2 с на фразу — повільніше, але краще з акцентами.',
    '每句约 2 秒 — 较慢，但对口音识别更好。'
  ],
  'Максимум (видеокарта NVIDIA)': ['Maximum (NVIDIA GPU)', 'Максимум (відеокарта NVIDIA)', '最高（NVIDIA 显卡）'],
  '≈1.3 ГБ': ['≈1.3 GB', '≈1.3 ГБ', '≈1.3 GB'],
  '≈0.1 с на фразу и лучшая точность. Первый запуск прогревается до 30 с.': [
    '≈0.1 s per phrase and the best accuracy. The first run warms up for up to 30 s.',
    '≈0.1 с на фразу і найкраща точність. Перший запуск прогрівається до 30 с.',
    '每句约 0.1 秒，准确度最高。首次运行需预热最多 30 秒。'
  ],
  'Смешанный — автоопределение (медленнее)': ['Mixed — auto-detect (slower)', 'Змішана — автовизначення (повільніше)', '混合 — 自动检测（较慢）'],
  'Загрузка {size}': ['Download {size}', 'Завантаження {size}', '下载 {size}'],
  'NVIDIA не найдена': ['NVIDIA not found', 'NVIDIA не знайдено', '未找到 NVIDIA'],
  Установлено: ['Installed', 'Встановлено', '已安装'],
  Доустановить: ['Finish install', 'Довстановити', '补全安装'],
  'Установить и выбрать': ['Install and select', 'Встановити й вибрати', '安装并选择'],
  'Загрузка: {name} — {v} / {v2} МБ': ['Downloading: {name} — {v} / {v2} MB', 'Завантаження: {name} — {v} / {v2} МБ', '正在下载：{name} — {v} / {v2} MB'],
  'Модели проверяются по SHA-256 после загрузки.': [
    'Models are verified by SHA-256 after download.',
    'Моделі перевіряються за SHA-256 після завантаження.',
    '模型下载后会通过 SHA-256 校验。'
  ],
  'Установка остановлена до загрузки модели — компьютер не прошёл проверку:': [
    'Installation stopped before the model download — this computer did not pass the check:',
    'Установлення зупинено до завантаження моделі — комп’ютер не пройшов перевірку:',
    '安装已在下载模型前停止 — 此电脑未通过检查：'
  ],
  'Всё равно установить': ['Install anyway', 'Усе одно встановити', '仍然安装'],
  'Распознавание речи не запускается': ['Speech recognition does not start', 'Розпізнавання мовлення не запускається', '语音识别无法启动'],
  'Сигнал есть — всё слышно.': ['Signal detected — all good.', 'Сигнал є — усе чути.', '有信号 — 一切都能听到。'],
  'Очень тихо — проверьте громкость.': ['Very quiet — check the volume.', 'Дуже тихо — перевірте гучність.', '声音很小 — 请检查音量。'],
  'Тишина. Проверьте выбранный микрофон и его громкость в Windows.': [
    'Silence. Check the selected microphone and its volume in Windows.',
    'Тиша. Перевірте вибраний мікрофон і його гучність у Windows.',
    '无声。请检查所选麦克风及其在 Windows 中的音量。'
  ],
  'Тишина. Включите звук в звонке/видео во время проверки.': [
    'Silence. Play sound in a call or video during the check.',
    'Тиша. Увімкніть звук у дзвінку чи відео під час перевірки.',
    '无声。检查时请在通话或视频中播放声音。'
  ],
  'Ошибка: {message}': ['Error: {message}', 'Помилка: {message}', '错误：{message}'],
  'Слушаю 4 с…': ['Listening for 4 s…', 'Слухаю 4 с…', '正在聆听 4 秒…'],
  'Слышит ли меня?': ['Can it hear me?', 'Чи чує мене?', '能听到我吗？'],
  'Мой микрофон': ['My microphone', 'Мій мікрофон', '我的麦克风'],
  'Ваша речь — источник «user»': ['Your speech — the “user” source', 'Ваше мовлення — джерело «user»', '您的讲话 — “user”来源'],
  'Системный по умолчанию': ['System default', 'Системний за замовчуванням', '系统默认'],
  'Звук с выбранного устройства воспроизведения: наушников, динамиков или канала Sonar.': [
    'Audio from the selected playback device: headphones, speakers or a Sonar channel.',
    'Звук із вибраного пристрою відтворення: навушників, динаміків або каналу Sonar.',
    '来自所选播放设备的声音：耳机、扬声器或 Sonar 通道。'
  ],
  'Автоматически — системный звук': ['Automatic — system audio', 'Автоматично — системний звук', '自动 — 系统音频'],
  'Выбранное устройство (список не получен)': ['The selected device (list unavailable)', 'Вибраний пристрій (список не отримано)', '所选设备（无法获取列表）'],
  'Список устройств не получен: {why}': ['Could not list the devices: {why}', 'Список пристроїв не отримано: {why}', '无法获取设备列表：{why}'],
  'Проверен весь звук Windows: {why}.': ['Checked all Windows audio: {why}.', 'Перевірено весь звук Windows: {why}.', '检查的是 Windows 的全部声音：{why}。'],
  'Если сессия начнётся сейчас, вместо выбранного устройства будет слышен весь звук Windows. Выбор сохранён: каждая новая сессия сначала пробует его.': [
    'If a session starts now, all Windows audio will be captured instead of the selected device. Your choice is kept: every new session tries it first.',
    'Якщо сесія почнеться зараз, замість вибраного пристрою буде чути весь звук Windows. Вибір збережено: кожна нова сесія спершу пробує його.',
    '如果现在开始会话，将收听 Windows 的全部声音，而不是所选设备。您的选择已保留：每次新会话都会先尝试它。'
  ],
  'Если помощник loopback.exe не заработает, вместо выбранного устройства будет слышен весь звук Windows, и статус об этом скажет. Если устройство отключено, приложение ждёт его.':
    [
      'If the helper loopback.exe does not work, all Windows audio will be captured instead of the selected device, and the status will say so. If the device is disconnected, the app waits for it.',
      'Якщо помічник loopback.exe не запрацює, замість вибраного пристрою буде чути весь звук Windows, і статус про це скаже. Якщо пристрій від’єднано, програма чекає на нього.',
      '如果辅助程序 loopback.exe 无法工作，将收听 Windows 的全部声音而不是所选设备，状态栏会说明。如果设备已断开，应用会等待它。'
    ],
  'Выбранное устройство недоступно': ['The selected device is unavailable', 'Вибраний пристрій недоступний', '所选设备不可用'],
  '«Автоматически» — весь звук Windows, как раньше. Отдельное устройство полезно, если звонок идёт в другие наушники или в канал виртуального микшера (например, Chat в SteelSeries Sonar). Выбор применяется при запуске новой сессии.':
    [
      '“Automatic” captures all Windows audio, as before. A specific device helps when the call goes to other headphones or to a virtual mixer channel (for example, Chat in SteelSeries Sonar). The choice applies when a new session starts.',
      '«Автоматично» — увесь звук Windows, як і раніше. Окремий пристрій корисний, якщо дзвінок іде в інші навушники або в канал віртуального мікшера (наприклад, Chat у SteelSeries Sonar). Вибір застосовується під час запуску нової сесії.',
      '“自动”捕获 Windows 的全部声音，与以前相同。如果通话声音输出到另一副耳机或虚拟混音器通道（例如 SteelSeries Sonar 中的 Chat），选择具体设备会更有用。该选择在开始新会话时生效。'
    ],
  Устройства: ['Devices', 'Пристрої', '设备'],
  'Сырое аудио на диск не пишется. Пауза и «Завершить» останавливают захват полностью.': [
    'Raw audio is never written to disk. Pause and “Stop” halt capture completely.',
    'Сире аудіо на диск не записується. Пауза і «Завершити» повністю зупиняють захоплення.',
    '原始音频不会写入磁盘。“暂停”和“结束”会完全停止捕获。'
  ],
  'Распознавание речи (локально, whisper.cpp)': [
    'Speech recognition (local, whisper.cpp)',
    'Розпізнавання мовлення (локально, whisper.cpp)',
    '语音识别（本地，whisper.cpp）'
  ],
  'Язык речи': ['Speech language', 'Мова мовлення', '语音语言'],
  'Потоков процессора': ['CPU threads', 'Потоків процесора', 'CPU 线程数'],
  'Конец фразы': ['End of phrase', 'Кінець фрази', '句末判定'],
  'Надёжнее — пауза 0,7 с (по умолчанию)': [
    'More reliable — 0.7 s pause (default)',
    'Надійніше — пауза 0,7 с (за замовчуванням)',
    '更可靠 — 停顿 0.7 秒（默认）'
  ],
  'Быстрее — пауза 0,4 с': ['Faster — 0.4 s pause', 'Швидше — пауза 0,4 с', '更快 — 停顿 0.4 秒'],
  'Быстрее — ответ раньше, но вопрос с паузой может разбиться на части. Применяется к следующей сессии.': [
    'Faster gives an answer sooner, but a question with a pause in it may get split into parts. Applies to the next session.',
    'Швидше — відповідь раніше, але питання з паузою може розбитися на частини. Застосовується до наступної сесії.',
    '更快 — 回答更早出现，但中间有停顿的问题可能被拆成几段。从下一次会话开始生效。'
  ],
  'Словарь терминов — помогает правильно писать названия (через запятую)': [
    'Term glossary — helps spell names correctly (comma-separated)',
    'Словник термінів — допомагає правильно писати назви (через кому)',
    '术语表 — 帮助正确拼写名称（用逗号分隔）'
  ],
  'Последняя задержка распознавания: {lastLatencyMs} мс': [
    'Last recognition latency: {lastLatencyMs} ms',
    'Остання затримка розпізнавання: {lastLatencyMs} мс',
    '最近一次识别延迟：{lastLatencyMs} 毫秒'
  ],
  'Быстрый ответ (Say it, тезисы)': ['Quick answer (Say it, talking points)', 'Швидка відповідь (Say it, тези)', '快速回答（Say it、要点）'],
  'Снимки экрана (vision)': ['Screenshots (vision)', 'Знімки екрана (vision)', '屏幕截图（视觉）'],
  Классификация: ['Classification', 'Класифікація', '分类'],
  'нужен ключ': ['key required', 'потрібен ключ', '需要密钥'],
  'без ключа': ['no key', 'без ключа', '无需密钥'],
  Название: ['Name', 'Назва', '名称'],
  'Адрес API': ['API address', 'Адреса API', 'API 地址'],
  'API-ключ': ['API key', 'API-ключ', 'API 密钥'],
  '(сохранён — введите новый, чтобы заменить)': [
    '(saved — enter a new one to replace it)',
    '(збережено — введіть новий, щоб замінити)',
    '（已保存 — 输入新密钥即可替换）'
  ],
  '(не обязателен)': ['(optional)', '(необов’язковий)', '（可选）'],
  'где взять': ['where to get it', 'де взяти', '在哪里获取'],
  'Ждать первый токен, мс': ['First token timeout, ms', 'Чекати перший токен, мс', '首个 token 等待时间，毫秒'],
  'Разрешить как запасной': ['Allow as fallback', 'Дозволити як резервний', '允许作为备用'],
  'Если основной провайдер недоступен (429/5xx/таймаут), запрос можно отправить сюда. Без этой галочки данные сюда не попадут.': [
    'If the main provider is unavailable (429/5xx/timeout), the request can go here. Without this box, no data is sent here.',
    'Якщо основний провайдер недоступний (429/5xx/таймаут), запит можна надіслати сюди. Без цієї позначки дані сюди не потраплять.',
    '如果主提供商不可用（429/5xx/超时），请求可以发到这里。不勾选此项，数据不会发送到这里。'
  ],
  'Ключ шифруется Windows (DPAPI) и не попадает в настройки, логи и экспорт.': [
    'The key is encrypted by Windows (DPAPI) and never ends up in settings, logs or exports.',
    'Ключ шифрується Windows (DPAPI) і не потрапляє в налаштування, журнали й експорт.',
    '密钥由 Windows（DPAPI）加密，不会出现在设置、日志和导出中。'
  ],
  'ID модели': ['Model ID', 'ID моделі', '模型 ID'],
  '— выберите модель —': ['— choose a model —', '— виберіть модель —', '— 选择模型 —'],
  'загрузка…': ['loading…', 'завантаження…', '加载中…'],
  'Обновить список из API': ['Refresh the list from the API', 'Оновити список з API', '从 API 刷新列表'],
  список: ['list', 'список', '列表'],
  вручную: ['manual', 'вручну', '手动'],
  'Соединение:': ['Connection:', 'З’єднання:', '连接：'],
  'ок, {models} моделей, {latencyMs} мс': [
    'ok, {models} models, {latencyMs} ms',
    'ок, {models} моделей, {latencyMs} мс',
    '正常，{models} 个模型，{latencyMs} 毫秒'
  ],
  'Текст:': ['Text:', 'Текст:', '文本：'],
  'ок, первый токен {ms} мс («{sample}»)': [
    'ok, first token {ms} ms (“{sample}”)',
    'ок, перший токен {ms} мс («{sample}»)',
    '正常，首个 token {ms} 毫秒（“{sample}”）'
  ],
  'Изображение:': ['Image:', 'Зображення:', '图像：'],
  'ок, модель видит картинки': ['ok, the model can see images', 'ок, модель бачить зображення', '正常，模型可以看到图片'],
  'нет — {error}. Для снимков будет локальный OCR.': [
    'no — {error}. Screenshots will use local OCR.',
    'ні — {error}. Для знімків буде локальний OCR.',
    '否 — {error}。截图将使用本地 OCR。'
  ],
  'Проверяю…': ['Checking…', 'Перевіряю…', '正在检查…'],
  '— не использовать —': ['— don’t use —', '— не використовувати —', '— 不使用 —'],
  'Подключённые провайдеры': ['Connected providers', 'Підключені провайдери', '已连接的提供商'],
  '+ Добавить': ['+ Add', '+ Додати', '+ 添加'],
  'ключ в DPAPI': ['key in DPAPI', 'ключ у DPAPI', '密钥在 DPAPI 中'],
  запасной: ['fallback', 'резервний', '备用'],
  Изменить: ['Change', 'Змінити', '更改'],
  'Пока нет. Для работы без интернета выберите Ollama.': [
    'None yet. Pick Ollama to work offline.',
    'Поки немає. Для роботи без інтернету виберіть Ollama.',
    '暂无。如需离线使用，请选择 Ollama。'
  ],
  'Какая модель за что отвечает': ['Which model does what', 'Яка модель за що відповідає', '各模型的用途'],
  'Список моделей берётся из API провайдера. Новую модель можно вписать вручную.': [
    'The model list comes from the provider’s API. You can type a new model in manually.',
    'Список моделей береться з API провайдера. Нову модель можна вписати вручну.',
    '模型列表来自提供商的 API。新模型可以手动输入。'
  ],
  Провайдеры: ['Providers', 'Провайдери', '提供商'],
  'Речь и звук': ['Speech & audio', 'Мова й звук', '语音与音频'],
  Подсказки: ['Overlay', 'Підказки', '提示窗口'],
  Приватность: ['Privacy', 'Приватність', '隐私'],
  Расходы: ['Spending', 'Витрати', '费用'],
  Диагностика: ['Diagnostics', 'Діагностика', '诊断'],
  'Окно подсказок': ['Overlay window', 'Вікно підказок', '提示窗口'],
  'Показать / скрыть': ['Show / hide', 'Показати / сховати', '显示 / 隐藏'],
  'Непрозрачность фона: {v}%': ['Background opacity: {v}%', 'Непрозорість фону: {v}%', '背景不透明度：{v}%'],
  'Фон окна подсказок просвечивает, текст остаётся чётким. 100% — непрозрачный.': [
    'The overlay background shows through while the text stays crisp. 100% is opaque.',
    'Фон вікна підказок просвічує, текст лишається чітким. 100% — непрозорий.',
    '提示窗口背景半透明，文字保持清晰。100% 为不透明。'
  ],
  'Размер шрифта: {v}%': ['Font size: {v}%', 'Розмір шрифту: {v}%', '字体大小：{v}%'],
  Тема: ['Theme', 'Тема', '主题'],
  Тёмная: ['Dark', 'Темна', '深色'],
  Светлая: ['Light', 'Світла', '浅色'],
  'Поверх всех окон': ['Always on top', 'Поверх усіх вікон', '始终置顶'],
  'Отвечать автоматически на распознанный вопрос': [
    'Answer recognized questions automatically',
    'Відповідати автоматично на розпізнане питання',
    '自动回答识别出的问题'
  ],
  'Выключено — ответ по кнопке/горячей клавише: дешевле и предсказуемее. Сомнительные реплики всегда показываются как «Возможный вопрос» без генерации.': [
    'Off — answers come on a button or shortcut: cheaper and more predictable. Uncertain lines always show as “Possible question” without generating.',
    'Вимкнено — відповідь за кнопкою чи гарячою клавішею: дешевше й передбачуваніше. Сумнівні репліки завжди показуються як «Можливе питання» без генерації.',
    '关闭 — 通过按钮或快捷键回答：更省钱，也更可控。不确定的发言始终显示为“可能的问题”，不会生成回答。'
  ],
  'Окно перетаскивается за верхнюю полосу и меняет размер за края. Положение и монитор запоминаются. Окно никогда не забирает фокус клавиатуры.': [
    'Drag the window by its top bar and resize it by the edges. Position and monitor are remembered. The window never takes keyboard focus.',
    'Вікно перетягується за верхню смугу і змінює розмір за краї. Положення й монітор запам’ятовуються. Вікно ніколи не забирає фокус клавіатури.',
    '拖动顶部栏可移动窗口，拖动边缘可调整大小。位置和显示器会被记住。窗口从不抢占键盘焦点。'
  ],
  'Защита от демонстрации экрана': ['Screen sharing protection', 'Захист від демонстрації екрана', '屏幕共享保护'],
  'Скрывать окно подсказок из захвата экрана': [
    'Hide the overlay from screen capture',
    'Приховувати вікно підказок із захоплення екрана',
    '在屏幕捕获中隐藏提示窗口'
  ],
  'Статус: {label}': ['Status: {label}', 'Статус: {label}', '状态：{label}'],
  'Это системный флаг Windows (SetWindowDisplayAffinity, WDA_EXCLUDEFROMCAPTURE). Он': [
    'This is a Windows system flag (SetWindowDisplayAffinity, WDA_EXCLUDEFROMCAPTURE). It',
    'Це системний прапорець Windows (SetWindowDisplayAffinity, WDA_EXCLUDEFROMCAPTURE). Він',
    '这是 Windows 系统标志（SetWindowDisplayAffinity、WDA_EXCLUDEFROMCAPTURE）。它'
  ],
  'не гарантирует': ['does not guarantee', 'не гарантує', '不保证'],
  'невидимость: разные программы захватывают экран по-разному, и мы не обходим средства контроля. Режим тренировки работает полноценно без него.': [
    'invisibility: different programs capture the screen differently, and we do not bypass monitoring tools. Practice mode works fully without it.',
    'невидимість: різні програми захоплюють екран по-різному, і ми не обходимо засоби контролю. Режим тренування повноцінно працює без нього.',
    '隐身：不同程序捕获屏幕的方式不同，我们也不会绕过监控工具。练习模式在没有它的情况下也能完整使用。'
  ],
  'Как проверить у себя (2 минуты):': ['How to check it yourself (2 minutes):', 'Як перевірити в себе (2 хвилини):', '自行检查方法（2 分钟）：'],
  'Откройте подсказки (оверлей) поверх окна.': [
    'Open the overlay on top of a window.',
    'Відкрийте підказки (оверлей) поверх вікна.',
    '在某个窗口上方打开提示窗口（悬浮窗）。'
  ],
  'Начните демонстрацию экрана в Zoom/Meet/Teams или OBS.': [
    'Start sharing your screen in Zoom/Meet/Teams or OBS.',
    'Почніть демонстрацію екрана в Zoom/Meet/Teams або OBS.',
    '在 Zoom/Meet/Teams 或 OBS 中开始屏幕共享。'
  ],
  'Посмотрите на результат со второго устройства/второго аккаунта или в окне предпросмотра OBS.': [
    'Look at the result from a second device or account, or in the OBS preview.',
    'Подивіться на результат з другого пристрою чи другого акаунта або у вікні попереднього перегляду OBS.',
    '从第二台设备/第二个帐户或在 OBS 预览窗口中查看结果。'
  ],
  'Оверлей не виден — защита работает для этого способа захвата. Виден — не полагайтесь на неё.': [
    'Overlay not visible — protection works for this capture method. Visible — do not rely on it.',
    'Оверлей не видно — захист працює для цього способу захоплення. Видно — не покладайтеся на нього.',
    '看不到悬浮窗 — 保护对这种捕获方式有效。能看到 — 不要依赖它。'
  ],
  'Проверено автоматически: захват экрана Chromium (Electron desktopCapturer) — окно исключается. Не проверено: Zoom, Teams, Meet, OBS Game/Window Capture, RDP — проверьте сами по шагам выше.':
    [
      'Checked automatically: Chromium screen capture (Electron desktopCapturer) excludes the window. Not checked: Zoom, Teams, Meet, OBS Game/Window Capture, RDP — check them yourself with the steps above.',
      'Перевірено автоматично: захоплення екрана Chromium (Electron desktopCapturer) — вікно виключається. Не перевірено: Zoom, Teams, Meet, OBS Game/Window Capture, RDP — перевірте самі за кроками вище.',
      '已自动检查：Chromium 屏幕捕获（Electron desktopCapturer）— 窗口被排除。未检查：Zoom、Teams、Meet、OBS 游戏/窗口捕获、RDP — 请按上述步骤自行检查。'
    ],
  'Скрывать из захвата и главное окно, и выбор области': [
    'Also hide the main window and the region picker from capture',
    'Приховувати із захоплення і головне вікно, і вибір області',
    '同时在捕获中隐藏主窗口和区域选择'
  ],
  'Тот же флаг Windows. Если на звонке попросят показать экран, окна Capri CoPilot не попадут в поток — но вы их видите. Не гарантия: зависит от программы захвата.':
    [
      'The same Windows flag. If you are asked to share your screen on a call, Capri CoPilot windows stay out of the stream — but you still see them. Not a guarantee: it depends on the capture program.',
      'Той самий прапорець Windows. Якщо під час дзвінка попросять показати екран, вікна Capri CoPilot не потраплять у потік — але ви їх бачите. Не гарантія: залежить від програми захоплення.',
      '同一个 Windows 标志。如果通话中被要求共享屏幕，Capri CoPilot 的窗口不会出现在画面中 — 但您自己能看到。这不是保证：取决于捕获程序。'
    ],
  'Окно и трей': ['Window & tray', 'Вікно й трей', '窗口与托盘'],
  'Сворачивать в трей при закрытии и сворачивании': [
    'Minimize to tray on close and minimize',
    'Згортати в трей під час закриття і згортання',
    '关闭和最小化时缩小到托盘'
  ],
  'Окно прячется в значок рядом с часами, приложение и сессия продолжают работать. Полный выход — через меню значка в трее.': [
    'The window hides into the tray icon; the app and session keep running. Quit fully from the tray icon menu.',
    'Вікно ховається в значок біля годинника, застосунок і сесія продовжують працювати. Повний вихід — через меню значка в треї.',
    '窗口会隐藏到时钟旁的图标中，应用和会话继续运行。完全退出请使用托盘图标菜单。'
  ],
  'Аварийная остановка полностью закрывает приложение': [
    'Emergency stop quits the app completely',
    'Аварійна зупинка повністю закриває застосунок',
    '紧急停止时完全关闭应用'
  ],
  'По умолчанию аварийная остановка только глушит захват и прячет подсказки, а приложение остаётся в трее. С этой опцией — приложение полностью завершается (процесса не остаётся).':
    [
      'By default an emergency stop only cuts capture and hides the overlay, and the app stays in the tray. With this option the app quits completely (no process is left).',
      'За замовчуванням аварійна зупинка лише вимикає захоплення і ховає підказки, а застосунок лишається в треї. З цією опцією застосунок повністю завершується (процесу не лишається).',
      '默认情况下，紧急停止只会切断捕获并隐藏提示，应用仍留在托盘中。启用此选项后，应用会完全退出（不留下进程）。'
    ],
  'Показать / скрыть подсказки': ['Show / hide overlay', 'Показати / сховати підказки', '显示 / 隐藏提示'],
  'Пауза / продолжить (или начать сессию)': ['Pause / continue (or start a session)', 'Пауза / продовжити (або почати сесію)', '暂停 / 继续（或开始会话）'],
  'Прокрутить подсказки вверх': ['Scroll overlay up', 'Прокрутити підказки вгору', '向上滚动提示'],
  'Прокрутить подсказки вниз': ['Scroll overlay down', 'Прокрутити підказки вниз', '向下滚动提示'],
  'Развернуть / подробный ответ': ['Expand / detailed answer', 'Розгорнути / детальна відповідь', '展开 / 详细回答'],
  'Аварийная остановка всего': ['Stop everything', 'Аварійна зупинка всього', '紧急停止全部'],
  'Глобальные горячие клавиши': ['Global shortcuts', 'Глобальні гарячі клавіші', '全局快捷键'],
  'Работают из любой программы (IDE, Zoom, OBS) и не перехватывают остальной ввод. Нажмите «Изменить», затем сочетание с Ctrl/Alt/Shift.': [
    'They work from any program (IDE, Zoom, OBS) and do not intercept other input. Press “Change”, then a combination with Ctrl/Alt/Shift.',
    'Працюють із будь-якої програми (IDE, Zoom, OBS) і не перехоплюють інше введення. Натисніть «Змінити», потім комбінацію з Ctrl/Alt/Shift.',
    '在任何程序中都有效（IDE、Zoom、OBS），且不会拦截其他输入。点击“更改”，然后按下包含 Ctrl/Alt/Shift 的组合键。'
  ],
  'Нажмите сочетание…': ['Press a combination…', 'Натисніть сполучення…', '请按下组合键…'],
  Разрешения: ['Permissions', 'Дозволи', '权限'],
  'Захват микрофона': ['Microphone capture', 'Захоплення мікрофона', '麦克风捕获'],
  'Снимки экрана по моей команде': ['Screenshots on my command', 'Знімки екрана за моєю командою', '按我的指令截屏'],
  'Никогда не делаются автоматически и не отправляются без подтверждения.': [
    'Never taken automatically and never sent without confirmation.',
    'Ніколи не робляться автоматично і не надсилаються без підтвердження.',
    '从不自动截屏，未经确认也不会发送。'
  ],
  'Отправка текста облачным провайдерам': ['Send text to cloud providers', 'Надсилання тексту хмарним провайдерам', '向云端提供商发送文本'],
  'Нужно для OpenAI / Anthropic / Gemini / AnyModel. Для Ollama не требуется.': [
    'Needed for OpenAI / Anthropic / Gemini / AnyModel. Not needed for Ollama.',
    'Потрібно для OpenAI / Anthropic / Gemini / AnyModel. Для Ollama не потрібно.',
    'OpenAI / Anthropic / Gemini / AnyModel 需要。Ollama 不需要。'
  ],
  'Телеметрии нет: приложение ничего не отправляет своим разработчикам.': [
    'No telemetry: the app sends nothing to its developers.',
    'Телеметрії немає: застосунок нічого не надсилає своїм розробникам.',
    '无遥测：应用不会向开发者发送任何数据。'
  ],
  'Работать без интернета': ['Work without internet', 'Працювати без інтернету', '离线工作'],
  'Блокирует все внешние адреса на уровне приложения. Работают только локальные модели (Ollama, LM Studio) и локальное распознавание.': [
    'Blocks all external addresses inside the app. Only local models (Ollama, LM Studio) and local recognition work.',
    'Блокує всі зовнішні адреси на рівні застосунку. Працюють лише локальні моделі (Ollama, LM Studio) і локальне розпізнавання.',
    '在应用层面阻止所有外部地址。仅本地模型（Ollama、LM Studio）和本地语音识别可用。'
  ],
  Данные: ['Data', 'Дані', '数据'],
  'История, транскрипты и индексы документов лежат в SQLite в': [
    'History, transcripts and document indexes are stored in SQLite in',
    'Історія, транскрипти й індекси документів зберігаються в SQLite у',
    '历史记录、转录和文档索引存储在 SQLite 中，位置：'
  ],
  '. Ключи — в отдельном файле, зашифрованном Windows (DPAPI). Сырое аудио не сохраняется.': [
    '. Keys are in a separate file encrypted by Windows (DPAPI). Raw audio is never saved.',
    '. Ключі — в окремому файлі, зашифрованому Windows (DPAPI). Сире аудіо не зберігається.',
    '。密钥保存在由 Windows（DPAPI）加密的单独文件中。原始音频不会被保存。'
  ],
  'Важно: то, что приложение не шлёт данные своим серверам, не значит, что данные не уходят провайдеру модели. Облачный провайдер получает текст вопроса и выбранный контекст по своей политике данных.':
    [
      'Note: the app not sending data to its own servers does not mean nothing reaches the model provider. A cloud provider receives the question text and the chosen context under its own data policy.',
      'Важливо: те, що застосунок не надсилає дані своїм серверам, не означає, що дані не йдуть провайдеру моделі. Хмарний провайдер отримує текст питання й вибраний контекст згідно зі своєю політикою даних.',
      '注意：应用不向自己的服务器发送数据，并不意味着数据不会发送给模型提供商。云端提供商会按照其数据政策接收问题文本和所选上下文。'
    ],
  'История и журнал диагностики удалены.': ['History and diagnostics log deleted.', 'Історію та журнал діагностики видалено.', '历史记录和诊断日志已删除。'],
  'Удалить всю историю': ['Delete all history', 'Видалити всю історію', '删除全部历史记录'],
  Лимиты: ['Limits', 'Ліміти', '上限'],
  'Максимум $ за сессию (пусто — без лимита)': [
    'Max $ per session (empty — no limit)',
    'Максимум $ за сесію (порожньо — без ліміту)',
    '每次会话最高 $（留空 — 无上限）'
  ],
  'Максимум $ в день': ['Max $ per day', 'Максимум $ на день', '每天最高 $'],
  'Запросов в минуту': ['Requests per minute', 'Запитів на хвилину', '每分钟请求数'],
  'Одновременных запросов': ['Concurrent requests', 'Одночасних запитів', '并发请求数'],
  'При достижении лимита платные запросы останавливаются до вашего подтверждения. Провайдер сам не переключается. Локальные модели лимитом $ не ограничиваются.':
    [
      'When a limit is reached, paid requests stop until you confirm. The provider never switches on its own. Local models are not subject to $ limits.',
      'Коли ліміт досягнуто, платні запити зупиняються до вашого підтвердження. Провайдер сам не перемикається. Локальні моделі лімітом $ не обмежуються.',
      '达到上限后，付费请求会暂停，直到您确认。提供商不会自动切换。本地模型不受 $ 上限限制。'
    ],
  'Цены моделей': ['Model prices', 'Ціни моделей', '模型价格'],
  'Цены меняются — впишите актуальные с сайта провайдера ($ за 1 млн токенов). Без цены расход показывается как «Цена неизвестна», а не $0.': [
    'Prices change — enter current ones from the provider’s site ($ per 1M tokens). Without a price, spending shows as “Price unknown”, not $0.',
    'Ціни змінюються — впишіть актуальні з сайту провайдера ($ за 1 млн токенів). Без ціни витрата показується як «Ціна невідома», а не $0.',
    '价格会变化 — 请填写提供商网站上的最新价格（每 100 万 token 的 $）。没有价格时，花费显示为“价格未知”，而不是 $0。'
  ],
  вход: ['input', 'вхід', '输入'],
  выход: ['output', 'вихід', '输出'],
  'Сначала выберите модели на вкладке «Провайдеры».': [
    'Choose models on the “Providers” tab first.',
    'Спершу виберіть моделі на вкладці «Провайдери».',
    '请先在“提供商”选项卡中选择模型。'
  ],
  'Текущая сессия': ['Current session', 'Поточна сесія', '当前会话'],
  'Запросов: {requests} · расход: {usd}': ['Requests: {requests} · spent: {usd}', 'Запитів: {requests} · витрати: {usd}', '请求：{requests} · 花费：{usd}'],
  ' · без цены: {unknownPriced}': [' · no price: {unknownPriced}', ' · без ціни: {unknownPriced}', ' · 无价格：{unknownPriced}'],
  'Проверка системы': ['System check', 'Перевірка системи', '系统检查'],
  'Запустить проверку': ['Run check', 'Запустити перевірку', '运行检查'],
  'Установить OCR (≈10 МБ)': ['Install OCR (≈10 MB)', 'Встановити OCR (≈10 МБ)', '安装 OCR（≈10 MB）'],
  'Проверит ключи, распознавание, соединение с моделями, горячие клавиши, защиту окна, офлайн-режим и базу.': [
    'Checks keys, recognition, model connections, shortcuts, window protection, offline mode and the database.',
    'Перевірить ключі, розпізнавання, з’єднання з моделями, гарячі клавіші, захист вікна, офлайн-режим і базу.',
    '将检查密钥、语音识别、模型连接、快捷键、窗口保护、离线模式和数据库。'
  ],
  'Проблема в Capri CoPilot': ['Problem in Capri CoPilot', 'Проблема в Capri CoPilot', 'Capri CoPilot 出现问题'],
  'Журнал (без ключей и текстов разговоров)': ['Log (no keys or conversation text)', 'Журнал (без ключів і текстів розмов)', '日志（不含密钥和对话文本）'],
  Пусто: ['Empty', 'Порожньо', '空'],
  // renderer/dashboard
  уровень: ['level', 'рівень', '电平'],
  'Отчёт скопирован — вставьте его в сообщение о проблеме.': [
    'Report copied — paste it into your problem report.',
    'Звіт скопійовано — вставте його в повідомлення про проблему.',
    '报告已复制 — 请将其粘贴到问题反馈中。'
  ],
  'Отчёт скопирован. Вставьте его в форму на GitHub, проверьте и отправьте.': [
    'Report copied. Paste it into the GitHub form, review it and submit.',
    'Звіт скопійовано. Вставте його у форму на GitHub, перевірте й надішліть.',
    '报告已复制。请将其粘贴到 GitHub 表单中，检查后提交。'
  ],
  'Скопировать отчёт диагностики': ['Copy diagnostics report', 'Скопіювати звіт діагностики', '复制诊断报告'],
  'Сообщить о проблеме на GitHub': ['Report a problem on GitHub', 'Повідомити про проблему на GitHub', '在 GitHub 上报告问题'],
  'В отчёте версии, железо, состояние распознавания и технический журнал — без ключей и текстов разговоров.': [
    'The report contains versions, hardware, speech recognition state and a technical log — no keys and no conversation text.',
    'У звіті — версії, залізо, стан розпізнавання й технічний журнал — без ключів і текстів розмов.',
    '报告包含版本、硬件、语音识别状态和技术日志 — 不含密钥和对话文本。'
  ],
  // shared
  'выбранное устройство воспроизведения недоступно': [
    'the selected playback device is unavailable',
    'вибраний пристрій відтворення недоступний',
    '所选播放设备不可用'
  ],
  'помощник loopback.exe не найден': ['the helper loopback.exe was not found', 'помічник loopback.exe не знайдено', '未找到辅助程序 loopback.exe'],
  'помощник loopback.exe не запускается или завершился с ошибкой': [
    'the helper loopback.exe does not start or has failed',
    'помічник loopback.exe не запускається або завершився з помилкою',
    '辅助程序 loopback.exe 无法启动或运行出错'
  ],
  'помощник loopback.exe не отвечает': ['the helper loopback.exe is not responding', 'помічник loopback.exe не відповідає', '辅助程序 loopback.exe 无响应'],
  'слышен весь звук Windows, потому что {why}': [
    'all Windows audio is being captured because {why}',
    'чути весь звук Windows, бо {why}',
    '正在收听 Windows 的全部声音，因为{why}'
  ],
  // renderer/lib
  'выключен в настройках': ['off in settings', 'вимкнено в налаштуваннях', '已在设置中关闭'],
  пауза: ['paused', 'пауза', '已暂停'],
  'микрофон недоступен: {msg}. Выберите другое устройство в настройках': [
    'microphone unavailable: {msg}. Pick another device in Settings',
    'мікрофон недоступний: {msg}. Виберіть інший пристрій у налаштуваннях',
    '麦克风不可用：{msg}。请在设置中选择其他设备'
  ],
  '{why} — переподключаюсь…': ['{why} — reconnecting…', '{why} — перепідключаюся…', '{why} — 正在重新连接…'],
  'смена микрофона': ['microphone changed', 'зміна мікрофона', '麦克风已更换'],
  'устройство подключено': ['device connected', 'пристрій підключено', '设备已连接'],
  'устройство отключено': ['device disconnected', 'пристрій від’єднано', '设备已断开'],
  'смена устройства вывода': ['output device changed', 'зміна пристрою виводу', '输出设备已更换'],
  'система не отдала аудиодорожку': ['the system returned no audio track', 'система не віддала аудіодоріжку', '系统未提供音轨'],
  'звук вывода по умолчанию (loopback)': ['default output audio (loopback)', 'звук виводу за замовчуванням (loopback)', '默认输出音频（loopback）'],
  микрофон: ['microphone', 'мікрофон', '麦克风'],
  // renderer/overlay
  'Слушаю…': ['Listening…', 'Слухаю…', '正在聆听…'],
  'Дослушиваю вопрос…': ['Hearing the question out…', 'Дослуховую питання…', '正在听完问题…'],
  'Генерирую…': ['Generating…', 'Генерую…', '正在生成…'],
  'Пауза — захват остановлен': ['Paused — capture stopped', 'Пауза — захоплення зупинено', '已暂停 — 捕获已停止'],
  '{v} с': ['{v} s', '{v} с', '{v} 秒'],
  Свернуть: ['Collapse', 'Згорнути', '收起'],
  Развернуть: ['Expand', 'Розгорнути', '展开'],
  Скрыть: ['Hide', 'Сховати', '隐藏'],
  Код: ['Code', 'Код', '代码'],
  '. Платные запросы остановлены.': ['. Paid requests are stopped.', '. Платні запити зупинено.', '。付费请求已暂停。'],
  '· уточнено': ['· refined', '· уточнено', '· 已更新'],
  'Жду вопрос.': ['Waiting for a question.', 'Чекаю на питання.', '等待提问。'],
  '— ответить сразу.': ['to answer right away.', '— відповісти одразу.', '— 立即回答。'],
  Копировать: ['Copy', 'Копіювати', '复制'],
  'Код появится после «Подробнее» или снимка экрана с режимом «с кодом».': [
    'Code appears after “Deep dive” or a screenshot with “with code”.',
    'Код з’явиться після «Детальніше» або знімка екрана з режимом «з кодом».',
    '代码会在点击“详细”或使用“含代码”模式截屏后出现。'
  ],
  'Пока пусто': ['Empty for now', 'Поки порожньо', '暂时为空'],
  // renderer/picker
  'Выделите область мышью. Esc — отмена.': [
    'Drag to select an area. Esc to cancel.',
    'Виділіть область мишею. Esc — скасувати.',
    '用鼠标框选区域。Esc — 取消。'
  ],
  'с кодом': ['with code', 'з кодом', '含代码'],
  'Размыть область': ['Blur area', 'Розмити область', '模糊区域'],
  'Отправится только выделенная область, после нажатия кнопки.': [
    'Only the selected area is sent, after you press a button.',
    'Буде надіслано лише виділену область, після натискання кнопки.',
    '只有框选的区域会在点击按钮后发送。'
  ],
  'Модель без vision: текст распознается локально (OCR) и уйдёт текстом.': [
    'Model without vision: text is read locally (OCR) and sent as text.',
    'Модель без vision: текст розпізнається локально (OCR) і піде текстом.',
    '模型不支持视觉：文字将在本地识别（OCR）并以文本形式发送。'
  ],
  'Нет vision-модели и OCR — установите OCR в «Диагностике».': [
    'No vision model or OCR — install OCR in “Diagnostics”.',
    'Немає vision-моделі та OCR — встановіть OCR у «Діагностиці».',
    '没有视觉模型和 OCR — 请在“诊断”中安装 OCR。'
  ],
  ' Обведите личные данные — они будут закрашены.': [
    ' Circle any personal data — it will be painted over.',
    ' Обведіть особисті дані — їх буде зафарбовано.',
    ' 框出个人信息 — 它们会被涂抹遮盖。'
  ],
  // Capri CoPilot: study defense
  'Похоже на файл с ключами или паролями — не добавлен': [
    'Looks like a file with keys or passwords — not added',
    'Схоже на файл із ключами або паролями — не додано',
    '看起来是包含密钥或密码的文件 — 未添加'
  ],
  'Формат {ext} не поддерживается': ['The {ext} format is not supported', 'Формат {ext} не підтримується', '不支持 {ext} 格式'],
  'Файлы без расширения не поддерживаются': ['Files without an extension are not supported', 'Файли без розширення не підтримуються', '不支持没有扩展名的文件'],
  'Это не обычный файл': ['This is not a regular file', 'Це не звичайний файл', '这不是普通文件'],
  'Файл кода больше {n} КБ — похоже на сгенерированный код или данные': [
    'The code file is larger than {n} KB — it looks like generated code or data',
    'Файл коду більший за {n} КБ — схоже на згенерований код або дані',
    '代码文件超过 {n} KB — 看起来是生成的代码或数据'
  ],
  'Двоичный файл, а не текст — не добавлен': [
    'A binary file, not text — not added',
    'Двійковий файл, а не текст — не додано',
    '这是二进制文件而非文本 — 未添加'
  ],
  'Системный флаг NSWindowSharingNone доступен. Результат зависит от способа захвата — проверьте у получателя: начните демонстрацию экрана и попросите участника звонка сказать, видно ли окно подсказок.':
    [
      'The NSWindowSharingNone system flag is available. The result depends on the capture method — check on the receiving side: start screen sharing and ask someone in the call whether the hint window is visible.',
      'Системний прапорець NSWindowSharingNone доступний. Результат залежить від способу захоплення — перевірте в отримувача: почніть демонстрацію екрана й попросіть учасника дзвінка сказати, чи видно вікно підказок.',
      '系统标志 NSWindowSharingNone 可用。结果取决于捕获方式 — 请在接收方检查：开始屏幕共享，并请通话中的其他人说明是否能看到提示窗口。'
    ],
  'Системный флаг WDA_EXCLUDEFROMCAPTURE доступен. Результат зависит от способа захвата — проверьте у получателя: начните демонстрацию экрана и попросите участника звонка сказать, видно ли окно подсказок.':
    [
      'The WDA_EXCLUDEFROMCAPTURE system flag is available. The result depends on how the screen is captured — check on the receiving side: start screen sharing and ask someone in the call whether they can see the hints window.',
      'Системний прапорець WDA_EXCLUDEFROMCAPTURE доступний. Результат залежить від способу захоплення — перевірте в отримувача: почніть демонстрацію екрана й попросіть учасника дзвінка сказати, чи видно вікно підказок.',
      '系统标志 WDA_EXCLUDEFROMCAPTURE 可用。效果取决于捕获方式 — 请在接收端确认：开始屏幕共享，并请通话中的其他人告诉您是否能看到提示窗口。'
    ],
  Преподаватель: ['Professor', 'Викладач', '老师'],
  'Не удалось импортировать': ['Could not import', 'Не вдалося імпортувати', '无法导入'],
  'Файл не найден': ['File not found', 'Файл не знайдено', '未找到文件'],
  'Провайдеру ответов уходит: текст текущего вопроса, последние минуты транскрипта, задание и учебные материалы курса (целиком или подходящие фрагменты) и заметки':
    [
      'The answer provider receives: the current question, the last minutes of the transcript, the assignment and the course materials (whole or relevant excerpts), and your notes',
      'Провайдеру відповідей надсилається: текст поточного питання, останні хвилини транскрипту, завдання й навчальні матеріали курсу (повністю або доречні фрагменти) та нотатки',
      '发送给回答提供商的内容：当前问题、最近几分钟的转录、作业要求和课程资料（完整内容或相关片段）以及笔记'
    ],
  'Выберите файлы кода и документы': ['Choose code files and documents', 'Виберіть файли коду й документи', '选择代码文件和文档'],
  'Код и документы': ['Code and documents', 'Код і документи', '代码和文档'],
  'Все файлы': ['All files', 'Усі файли', '所有文件'],
  'Выберите папку проекта или лабораторной': ['Choose the folder of your project or lab', 'Виберіть папку проєкту або лабораторної', '选择项目或实验的文件夹'],
  Текст: ['Text', 'Текст', '文本'],
  'Материалы не поместились в контекст модели — отвечаю по сокращённой выборке. Уменьшите бюджет контекста в настройках.': [
    'The materials did not fit into the model’s context — answering from a smaller selection. Lower the context budget in Settings.',
    'Матеріали не вмістилися в контекст моделі — відповідаю за скороченою вибіркою. Зменште бюджет контексту в налаштуваннях.',
    '资料超出了模型的上下文 — 正在用精简后的资料回答。请在设置中降低上下文预算。'
  ],
  'Учебный контекст': ['Study context', 'Навчальний контекст', '学习资料'],
  'Готовы к защите?': ['Ready for your defense?', 'Готові до захисту?', '准备好答辩了吗？'],
  'Очно / репетиция': ['In person / rehearsal', 'Очно / репетиція', '现场 / 排练'],
  'Онлайн-защита (звонок)': ['Online defense (call)', 'Онлайн-захист (дзвінок)', '线上答辩（通话）'],
  'Лекция (только транскрипт)': ['Lecture (transcript only)', 'Лекція (лише транскрипт)', '讲座（仅转录）'],
  'Вопросы слышны через микрофон — очная защита или репетиция; их можно и вводить текстом. Подсказки на любую речь.': [
    'Questions are heard through the microphone — an in-person defense or a rehearsal; you can also type them. Hints follow any speech.',
    'Питання чути через мікрофон — очний захист або репетиція; їх можна й вводити текстом. Підказки на будь-яке мовлення.',
    '通过麦克风听取问题 — 适用于现场答辩或排练；也可以输入文字。对任何语音都给出提示。'
  ],
  'Подсказки только на речь преподавателя из звонка (системный звук). Ваш голос — в транскрипт и контекст.': [
    'Hints only for the professor’s speech from the call (system audio). Your voice goes into the transcript and context.',
    'Підказки лише на мовлення викладача з дзвінка (системний звук). Ваш голос — у транскрипт і контекст.',
    '仅针对通话中老师的讲话（系统音频）给出提示。您的声音会进入转录和上下文。'
  ],
  'Без подсказок: транскрипт лекции или консультации и вопросы сохраняются локально.': [
    'No hints: the transcript of the lecture or consultation and its questions are saved locally.',
    'Без підказок: транскрипт лекції або консультації та питання зберігаються локально.',
    '不提供提示：讲座或答疑的转录和问题保存在本地。'
  ],
  'Звук преподавателя (звонок)': ['Professor’s audio (call)', 'Звук викладача (дзвінок)', '老师的音频（通话）'],
  'Слушаю… Говорите или включите звук звонка.': [
    'Listening… Speak or turn on the call audio.',
    'Слухаю… Говоріть або увімкніть звук дзвінка.',
    '正在聆听… 请讲话，或打开通话音频。'
  ],
  'Звук преподавателя: {label}': ['Professor’s audio: {label}', 'Звук викладача: {label}', '老师的音频：{label}'],
  преподаватель: ['professor', 'викладач', '老师'],
  Материалы: ['Materials', 'Матеріали', '资料'],
  'Помощник слушает защиту, вовремя замечает вопрос преподавателя и показывает короткий ответ с опорой на ваш код, отчёт и конспекты. Распознавание речи — на этом компьютере, модель для ответов вы выбираете сами.':
    [
      'The assistant listens to your defense, notices the professor’s question in time and shows a short answer based on your code, report and notes. Speech recognition runs on this computer; you choose the model for answers yourself.',
      'Помічник слухає захист, вчасно помічає питання викладача й показує коротку відповідь на основі вашого коду, звіту та конспектів. Розпізнавання мовлення — на цьому комп’ютері, модель для відповідей ви обираєте самі.',
      '助手会聆听您的答辩，及时识别老师的问题，并根据您的代码、报告和笔记给出简短的回答。语音识别在本机运行，回答所用的模型由您自己选择。'
    ],
  'Звук: вы и преподаватель — раздельно': ['Audio: you and the professor, separately', 'Звук: ви й викладач — окремо', '音频：您和老师分开采集'],
  'Микрофон — это вы (и аудитория, если защита очная). Системный звук — голос преподавателя из Zoom, Meet, Teams или браузера, если защита онлайн.': [
    'The microphone is you (and the room, if the defense is in person). System audio is the professor’s voice from Zoom, Meet, Teams or the browser, if the defense is online.',
    'Мікрофон — це ви (і аудиторія, якщо захист очний). Системний звук — голос викладача з Zoom, Meet, Teams або браузера, якщо захист онлайн.',
    '麦克风是您（现场答辩时也包括教室里的声音）。系统音频是线上答辩时来自 Zoom、Meet、Teams 或浏览器的老师声音。'
  ],
  'Что будете защищать?': ['What are you defending?', 'Що будете захищати?', '您要答辩什么？'],
  'Добавить файлы': ['Add files', 'Додати файли', '添加文件'],
  'Добавить папку': ['Add folder', 'Додати папку', '添加文件夹'],
  '…и ещё {n}': ['…and {n} more', '…і ще {n}', '…还有 {n} 个'],
  'Ответы о вашей работе строятся только на загруженных материалах: коде, отчёте, конспектах. Задание и вопросы к модулю можно добавить позже на странице «Учебный контекст».':
    [
      'Answers about your work rely only on the uploaded materials: code, report, notes. You can add the assignment and module questions later on the «Study context» page.',
      'Відповіді про вашу роботу спираються лише на завантажені матеріали: код, звіт, конспекти. Завдання й питання до модуля можна додати пізніше на сторінці «Навчальний контекст».',
      '关于您作业的回答只基于已上传的资料：代码、报告、笔记。作业要求和模块问题可以稍后在“学习资料”页面添加。'
    ],
  'Используйте AI-подсказки только там, где это разрешают правила курса и преподаватель, — например, чтобы готовиться и репетировать защиту. Записывать звук можно только с согласия участников. Capri CoPilot не обходит прокторинг и средства контроля и не обещает невидимости.':
    [
      'Use AI hints only where the course rules and your professor allow it — for example, to prepare and rehearse your defense. Record audio only with the participants’ consent. Capri CoPilot does not bypass proctoring or monitoring tools and does not promise invisibility.',
      'Використовуйте AI-підказки лише там, де це дозволяють правила курсу й викладач, — наприклад, щоб готуватися й репетирувати захист. Записувати звук можна лише за згодою учасників. Capri CoPilot не обходить прокторинг і засоби контролю та не обіцяє невидимості.',
      '仅在课程规定和老师允许的情况下使用 AI 提示 — 例如用于准备和排练答辩。只有在参与者同意时才能录音。Capri CoPilot 不会绕过监考或监控工具，也不承诺隐身。'
    ],
  'Очень простыми словами': ['In very simple words', 'Дуже простими словами', '用非常简单的话'],
  'Задание / методичка / вопросы к модулю': [
    'Task / Lab assignment / Module questions',
    'Завдання / Методичка / Питання до модуля',
    '任务 / 实验指导 / 模块问题'
  ],
  'Сохраняю…': ['Saving…', 'Зберігаю…', '正在保存…'],
  'Вставьте условие лабораторной, вариант, требования из методички или список вопросов к модулю. Этот текст попадает в каждый ответ целиком.': [
    'Paste the lab task, your variant, the requirements from the guidelines or the list of module questions. This text goes into every answer in full.',
    'Вставте умову лабораторної, варіант, вимоги з методички або список питань до модуля. Цей текст потрапляє в кожну відповідь повністю.',
    '粘贴实验题目、您的题号、实验指导中的要求或模块问题列表。这段文字会完整地加入每个回答。'
  ],
  'Материалы: код, отчёты, конспекты': ['Materials: code, reports, notes', 'Матеріали: код, звіти, конспекти', '资料：代码、报告、笔记'],
  'Перетащите сюда файлы или папку проекта. Код: .py .js .ts .jsx .tsx .cpp .c .h .java .cs .go .rs .sql .html .css .sh и другие; документы: PDF, DOCX, TXT, MD. Всё читается на этом компьютере; папки node_modules, .git, build и файлы с ключами пропускаются.':
    [
      'Drop files or a project folder here. Code: .py .js .ts .jsx .tsx .cpp .c .h .java .cs .go .rs .sql .html .css .sh and more; documents: PDF, DOCX, TXT, MD. Everything is read on this computer; node_modules, .git, build folders and files with keys are skipped.',
      'Перетягніть сюди файли або папку проєкту. Код: .py .js .ts .jsx .tsx .cpp .c .h .java .cs .go .rs .sql .html .css .sh та інші; документи: PDF, DOCX, TXT, MD. Усе читається на цьому комп’ютері; папки node_modules, .git, build і файли з ключами пропускаються.',
      '将文件或项目文件夹拖到这里。代码：.py .js .ts .jsx .tsx .cpp .c .h .java .cs .go .rs .sql .html .css .sh 等；文档：PDF、DOCX、TXT、MD。所有内容都在本机读取；node_modules、.git、build 文件夹以及含密钥的文件会被跳过。'
    ],
  'Импорт…': ['Importing…', 'Імпорт…', '正在导入…'],
  'Название (например, «Лекция 5 — графы»)': [
    'Title (for example, «Lecture 5 — graphs»)',
    'Назва (наприклад, «Лекція 5 — графи»)',
    '标题（例如“第 5 讲 — 图”）'
  ],
  'Вставьте конспект, отчёт или код': ['Paste notes, a report or code', 'Вставте конспект, звіт або код', '粘贴笔记、报告或代码'],
  'Материалов пока нет. Без них ответы будут общими: факты о вашей работе не придумываются.': [
    'No materials yet. Without them answers stay general: facts about your work are never made up.',
    'Матеріалів поки немає. Без них відповіді будуть загальними: факти про вашу роботу не вигадуються.',
    '还没有资料。没有资料时回答只会比较笼统：不会编造关于您作业的事实。'
  ],
  'Да, очистить': ['Yes, clear', 'Так, очистити', '是的，清空'],
  'Очистить контекст': ['Clear context', 'Очистити контекст', '清空资料'],
  'Заметки (факты, которые вы подтверждаете: вариант, версия языка, что сделали сами)': [
    'Notes (facts you confirm: your variant, language version, what you did yourself)',
    'Нотатки (факти, які ви підтверджуєте: варіант, версія мови, що зробили самі)',
    '笔记（您确认的事实：题号、语言版本、哪些是自己完成的）'
  ],
  'Например: вариант 7; Python 3.12; сортировку слиянием писал сам, тесты — pytest': [
    'For example: variant 7; Python 3.12; I wrote the merge sort myself, tests use pytest',
    'Наприклад: варіант 7; Python 3.12; сортування злиттям писав сам, тести — pytest',
    '例如：第 7 题；Python 3.12；归并排序是我自己写的，测试用 pytest'
  ],
  код: ['code', 'код', '代码'],
  документ: ['document', 'документ', '文档'],
  '{n} стр.': ['{n} lines', '{n} рядк.', '{n} 行'],
  'Удалить {name}': ['Remove {name}', 'Видалити {name}', '删除 {name}'],
  'Добавлено файлов: {added}. Пропущено: {skipped}.': [
    'Files added: {added}. Skipped: {skipped}.',
    'Додано файлів: {added}. Пропущено: {skipped}.',
    '已添加文件：{added}。已跳过：{skipped}。'
  ],
  Закрыть: ['Close', 'Закрити', '关闭'],
  'В папке больше файлов, чем можно импортировать за раз (300 файлов, 60 МБ): добавлены первые.': [
    'The folder has more files than one import allows (300 files, 60 MB): the first ones were added.',
    'У папці більше файлів, ніж можна імпортувати за раз (300 файлів, 60 МБ): додано перші.',
    '文件夹中的文件超过单次导入的上限（300 个文件、60 MB）：已添加前面的部分。'
  ],
  'Нет доступа «Запись экрана и системного звука»: без него не слышен преподаватель на онлайн-защите и не работают снимки экрана.': [
    'No “Screen & System Audio Recording” access: without it the professor cannot be heard in an online defense and screenshots do not work.',
    'Немає доступу «Запис екрана й системного звуку»: без нього не чути викладача на онлайн-захисті й не працюють знімки екрана.',
    '没有“录屏与系统录音”权限：线上答辩时听不到老师的声音，也无法截屏。'
  ],
  'Слышит ли преподавателя?': ['Can it hear the professor?', 'Чи чує викладача?', '能听到老师吗？'],
  'Совет: наушники убирают эхо звонка в микрофоне.': [
    'Tip: headphones keep the call audio out of your mic.',
    'Порада: навушники прибирають луну дзвінка в мікрофоні.',
    '提示：戴耳机可以避免通话声音进入麦克风。'
  ],
  'Источник звука преподавателя — устройство воспроизведения': [
    'Source of the professor’s audio — playback device',
    'Джерело звуку викладача — пристрій відтворення',
    '老师音频的来源 — 播放设备'
  ],
  'Итог сессии': ['Session summary', 'Підсумок сесії', '会话总结'],
  Ответы: ['Answers', 'Відповіді', '回答'],
  'Режим и язык ответов': ['Answer mode and language', 'Режим і мова відповідей', '回答模式和语言'],
  'Режим защиты': ['Defense mode', 'Режим захисту', '答辩模式'],
  'Ответ всегда пишется на выбранном языке, на каком бы языке ни прозвучал вопрос. Язык распознавания речи настраивается отдельно — в «Речь и звук».': [
    'The answer is always written in the chosen language, whatever language the question was asked in. The speech recognition language is set separately — in «Speech & audio».',
    'Відповідь завжди пишеться обраною мовою, хоч би якою мовою прозвучало питання. Мова розпізнавання мовлення налаштовується окремо — у «Мова й звук».',
    '无论问题用什么语言提出，回答始终使用所选语言。语音识别语言需在“语音与音频”中单独设置。'
  ],
  'Бюджет контекста': ['Context budget', 'Бюджет контексту', '上下文预算'],
  'Сколько материалов курса может уйти в один ответ': [
    'How much of the course materials one answer may carry',
    'Скільки матеріалів курсу може піти в одну відповідь',
    '单个回答可以携带多少课程资料'
  ],
  '~{n} токенов': ['~{n} tokens', '~{n} токенів', '约 {n} 个 token'],
  'Если всё не помещается, большие файлы идут фрагментами, подходящими к вопросу. Для локальных моделей (Ollama, LM Studio) выберите 4k–8k, облачным подходит 16k–64k. Чем больше бюджет, тем дороже запрос и дольше первый ответ.':
    [
      'If not everything fits, large files go in as excerpts that match the question. For local models (Ollama, LM Studio) choose 4k–8k; cloud models do well with 16k–64k. A bigger budget makes each request more expensive and the first answer slower.',
      'Якщо все не вміщується, великі файли йдуть фрагментами, що підходять до питання. Для локальних моделей (Ollama, LM Studio) оберіть 4k–8k, хмарним підходить 16k–64k. Що більший бюджет, то дорожчий запит і довша перша відповідь.',
      '如果放不下全部内容，大文件会以与问题相关的片段形式加入。本地模型（Ollama、LM Studio）请选择 4k–8k，云端模型适合 16k–64k。预算越大，请求越贵，首个回答也越慢。'
    ],
  'Захват системного звука (голос преподавателя в звонке)': [
    'System audio capture (the professor’s voice in a call)',
    'Захоплення системного звуку (голос викладача в дзвінку)',
    '系统音频捕获（通话中老师的声音）'
  ],
  'Вы отвечаете за то, разрешены ли запись и AI-подсказки на конкретной защите или занятии. Сообщайте участникам о записи.': [
    'You are responsible for whether recording and AI hints are allowed at a given defense or class. Tell the participants about the recording.',
    'Ви відповідаєте за те, чи дозволені запис і AI-підказки на конкретному захисті чи занятті. Повідомляйте учасників про запис.',
    '录音和 AI 提示在某次答辩或课堂上是否被允许，由您自己负责。请告知参与者正在录音。'
  ],
  'Файлов: {files} · ~{tokens} токенов из {budget}': [
    'Files: {files} · ~{tokens} of {budget} tokens',
    'Файлів: {files} · ~{tokens} токенів із {budget}',
    '文件：{files} · 约 {tokens} / {budget} 个 token'
  ],
  'в ответ идёт всё целиком': ['everything goes into the answer in full', 'у відповідь іде все повністю', '全部内容都会完整加入回答'],
  'не всё помещается: большие файлы идут фрагментами, подходящими к вопросу': [
    'not everything fits: large files go in as excerpts that match the question',
    'не все вміщується: великі файли йдуть фрагментами, що підходять до питання',
    '放不下全部内容：大文件会以与问题相关的片段形式加入'
  ],
  'звук преподавателя недоступен: {msg}': ['the professor’s audio is unavailable: {msg}', 'звук викладача недоступний: {msg}', '老师的音频不可用：{msg}'],
  'звук преподавателя недоступен: {why}, а весь звук Windows захватить не удалось: {msg}': [
    'the professor’s audio is unavailable: {why}, and all Windows audio could not be captured: {msg}',
    'звук викладача недоступний: {why}, а весь звук Windows захопити не вдалося: {msg}',
    '老师的音频不可用：{why}，且无法捕获 Windows 的全部声音：{msg}'
  ],
  'Преподавателя не слышно: выбранное устройство воспроизведения недоступно. Подключите его, и звук вернётся сам; другое устройство из «Настройки → Речь и звук» включится со следующей сессии.':
    [
      'The professor cannot be heard: the selected playback device is unavailable. Connect it and the sound comes back by itself; another device from «Settings → Speech & audio» takes effect with the next session.',
      'Викладача не чути: вибраний пристрій відтворення недоступний. Під’єднайте його, і звук повернеться сам; інший пристрій із «Налаштування → Мова й звук» увімкнеться з наступної сесії.',
      '听不到老师的声音：所选播放设备不可用。重新连接后声音会自动恢复；在“设置 → 语音与音频”中选择的其他设备将从下一次会话开始生效。'
    ],
  'Захватывается ВЕСЬ звук Windows, а не только выбранное устройство, потому что {why}. Вместе с голосом преподавателя слышно всё остальное, что играет на компьютере.':
    [
      'ALL Windows audio is being captured, not just the selected device, because {why}. Everything else playing on this computer is heard along with the professor’s voice.',
      'Захоплюється ВЕСЬ звук Windows, а не лише вибраний пристрій, бо {why}. Разом із голосом викладача чути все інше, що грає на комп’ютері.',
      '正在捕获 Windows 的全部声音，而不只是所选设备，因为{why}。除了老师的声音，电脑上播放的其他声音也会被收进来。'
    ],
  'Защита лабораторной': ['Lab defense', 'Захист лабораторної', '实验答辩'],
  'Домашняя / курсовая': ['Homework / coursework', 'Домашня / курсова', '作业 / 课程设计'],
  'Модуль / экзамен': ['Module / exam', 'Модуль / іспит', '模块考核 / 考试'],
  'Ответы по вашему коду и отчёту: как работает, почему так, сложность, граничные случаи': [
    'Answers from your code and report: how it works, why it is done this way, complexity, edge cases',
    'Відповіді за вашим кодом і звітом: як працює, чому так, складність, граничні випадки',
    '根据您的代码和报告回答：如何工作、为什么这样做、复杂度、边界情况'
  ],
  'Пошаговое решение, которое можно проговорить вслух': [
    'A step-by-step solution you can say out loud',
    'Покрокове розв’язання, яке можна проговорити вголос',
    '可以大声讲出来的分步解答'
  ],
  'Определение, три главных тезиса и короткий пример': [
    'A definition, three key points and a short example',
    'Визначення, три головні тези й короткий приклад',
    '定义、三个要点和一个简短的例子'
  ],
  // Capri CoPilot: study defense
  'Режим: {mode}': ['Mode: {mode}', 'Режим: {mode}', '模式：{mode}'],
  'Это не изображение PNG или JPEG (или оно больше 20 МБ)': [
    'This is not a PNG or JPEG image (or it is larger than 20 MB)',
    'Це не зображення PNG або JPEG (або воно більше за 20 МБ)',
    '这不是 PNG 或 JPEG 图像（或大于 20 MB）'
  ],
  'В буфере обмена нет изображения. Скопируйте снимок экрана (Win+Shift+S) или картинку и повторите.': [
    'There is no image on the clipboard. Copy a screenshot (Win+Shift+S) or a picture and try again.',
    'У буфері обміну немає зображення. Скопіюйте знімок екрана (Win+Shift+S) або картинку й повторіть.',
    '剪贴板中没有图像。请复制屏幕截图（Win+Shift+S）或图片后重试。'
  ],
  'Не удалось прочитать изображение': ['Could not read the image', 'Не вдалося прочитати зображення', '无法读取图像'],
  'Ответь в текущем режиме': ['Answer in the current mode', 'Відповідь у поточному режимі', '按当前模式回答'],
  '[Изображение] {v}': ['[Image] {v}', '[Зображення] {v}', '[图像] {v}'],
  'Уточнять пока нечего — сначала нужен ответ': [
    'Nothing to refine yet — get an answer first',
    'Поки нічого уточнювати — спершу потрібна відповідь',
    '暂无可细化的内容——请先获取回答'
  ],
  'Сохранено: {path}': ['Saved: {path}', 'Збережено: {path}', '已保存：{path}'],
  'Язык ответа': ['Answer language', 'Мова відповіді', '回答语言'],
  'Или нажмите {keys} в этом окне': ['Or press {keys} in this window', 'Або натисніть {keys} у цьому вікні', '或在此窗口中按 {keys}'],
  'Картинка из буфера': ['Image from clipboard', 'Картинка з буфера', '剪贴板图片'],
  'Прикрепить изображение': ['Attach image', 'Прикріпити зображення', '附加图片'],
  Уточнение: ['Follow-up', 'Уточнення', '追问'],
  'клавиши 1 / 2 / 3 меняют режим, {keys} — ответ по картинке': [
    'keys 1 / 2 / 3 switch the mode, {keys} answers an image',
    'клавіші 1 / 2 / 3 змінюють режим, {keys} — відповідь за картинкою',
    '按 1 / 2 / 3 切换模式，{keys} 按图片回答'
  ],
  'Журнал вопросов и ответов · {n}': ['Q&A log · {n}', 'Журнал запитань і відповідей · {n}', '问答记录 · {n}'],
  'Конспект защиты в Markdown': ['Defense recap in Markdown', 'Конспект захисту в Markdown', 'Markdown 格式的答辩纪要'],
  Скопировано: ['Copied', 'Скопійовано', '已复制'],
  'Копировать конспект': ['Copy recap', 'Копіювати конспект', '复制纪要'],
  'Нужен файл изображения до 25 МБ': ['An image file up to 25 MB is needed', 'Потрібен файл зображення до 25 МБ', '需要不超过 25 MB 的图片文件'],
  'Язык ответа: {lang}': ['Answer language: {lang}', 'Мова відповіді: {lang}', '回答语言：{lang}'],
  'Уточнить ответ': ['Refine the answer', 'Уточнити відповідь', '细化回答'],
  'Ответить по картинке из буфера обмена': ['Answer the image on the clipboard', 'Відповісти за картинкою з буфера обміну', '根据剪贴板中的图片回答'],
  'Ответ в формате выбранного режима защиты': [
    'An answer in the format of the selected defense mode',
    'Відповідь у форматі вибраного режиму захисту',
    '按所选答辩模式的格式回答'
  ],
  '⚡ Короче (1–2 предложения)': ['⚡ Shorter (1–2 sentences)', '⚡ Коротше (1–2 речення)', '⚡ 更简短（1–2 句）'],
  '🌱 Проще, своими словами': ['🌱 In simpler words', '🌱 Простішими словами', '🌱 说得更简单'],
  '🔍 Объясни код подробно': ['🔍 Explain the code in detail', '🔍 Поясни код детально', '🔍 详细解释代码'],
  '💡 Приведи пример': ['💡 Give an example', '💡 Наведи приклад', '💡 举个例子'],
  'Конспект защиты — Capri CoPilot': ['Defense recap — Capri CoPilot', 'Конспект захисту — Capri CoPilot', '答辩纪要 — Capri CoPilot'],
  Дата: ['Date', 'Дата', '日期'],
  Вопросов: ['Questions', 'Запитань', '问题数'],
  'В этой сессии ещё не было ответов.': ['There were no answers in this session yet.', 'У цій сесії ще не було відповідей.', '本次会话还没有回答。'],
  Ответ: ['Answer', 'Відповідь', '回答'],
  'Ответ по изображению': ['Answer to the image', 'Відповідь за зображенням', '图片回答'],
  'Подготовлено Capri CoPilot по вашим материалам. Проверьте факты, прежде чем учить по этому конспекту.': [
    'Prepared by Capri CoPilot from your materials. Check the facts before you study from this recap.',
    'Підготовлено Capri CoPilot за вашими матеріалами. Перевірте факти, перш ніж вчити за цим конспектом.',
    '由 Capri CoPilot 根据您的资料整理。请先核实事实，再用这份纪要复习。'
  ],
  'Режим: защита лабораторной': ['Mode: lab defense', 'Режим: захист лабораторної', '模式：实验答辩'],
  'Режим: домашняя / курсовая': ['Mode: homework / coursework', 'Режим: домашня / курсова', '模式：作业 / 课程设计'],
  'Режим: модуль / экзамен': ['Mode: module / exam', 'Режим: модуль / іспит', '模式：模块 / 考试'],
  'Профили предметов': ['Subject workspaces', 'Профілі предметів', '科目工作区'],
  '+ Новый профиль': ['+ New workspace', '+ Новий профіль', '+ 新建工作区'],
  'Каждый профиль хранит свои файлы, задание, заметки, режим защиты и язык ответа.': [
    'Each workspace keeps its own files, assignment, notes, defense mode and answer language.',
    'Кожен профіль зберігає свої файли, завдання, нотатки, режим захисту й мову відповіді.',
    '每个工作区都保存自己的文件、作业、笔记、答辩模式和回答语言。'
  ],
  'Во время сессии профиль не переключается: сначала остановите её.': [
    'A workspace cannot be switched during a session: stop the session first.',
    'Під час сесії профіль не перемикається: спершу зупиніть її.',
    '会话进行中无法切换工作区：请先停止会话。'
  ],
  'Профиль предмета': ['Subject workspace', 'Профіль предмета', '科目工作区'],
  'Например, «ООП — лабораторная 4»': ['For example, «OOP — lab 4»', 'Наприклад, «ООП — лабораторна 4»', '例如：«面向对象 — 实验 4»'],
  'Название нового профиля': ['Name of the new workspace', 'Назва нового профілю', '新工作区的名称'],
  Создать: ['Create', 'Створити', '创建'],
  'Новое название для «{name}»': ['New name for «{name}»', 'Нова назва для «{name}»', '«{name}» 的新名称'],
  'файлов: {n}': ['files: {n}', 'файлів: {n}', '文件：{n}'],
  'Открыт сейчас': ['Active', 'Відкрито зараз', '当前使用'],
  Открыть: ['Open', 'Відкрити', '打开'],
  'Открыть «{name}»': ['Open «{name}»', 'Відкрити «{name}»', '打开«{name}»'],
  Переименовать: ['Rename', 'Перейменувати', '重命名'],
  'Переименовать «{name}»': ['Rename «{name}»', 'Перейменувати «{name}»', '重命名«{name}»'],
  'Удалить профиль «{name}»': ['Delete workspace «{name}»', 'Видалити профіль «{name}»', '删除工作区«{name}»'],
  'Удалить «{name}» вместе с файлами ({n}), заданием и заметками? Это нельзя отменить.': [
    'Delete «{name}» with its files ({n}), assignment and notes? This cannot be undone.',
    'Видалити «{name}» разом із файлами ({n}), завданням і нотатками? Це не можна скасувати.',
    '删除«{name}»及其文件（{n} 个）、作业和笔记？此操作无法撤销。'
  ],
  'Да, удалить': ['Yes, delete', 'Так, видалити', '是的，删除'],
  'Нельзя удалить последний профиль предмета': [
    'You cannot delete the last workspace',
    'Не можна видалити останній профіль предмета',
    '无法删除最后一个工作区'
  ],
  'Профиль предмета не найден': ['Workspace not found', 'Профіль предмета не знайдено', '未找到工作区'],
  'Новый предмет': ['New subject', 'Новий предмет', '新科目'],
  'Остановите сессию, чтобы переключить профиль предмета.': [
    'Stop the session to switch the workspace.',
    'Зупиніть сесію, щоб перемкнути профіль предмета.',
    '请先停止会话再切换工作区。'
  ],
  'Остановите сессию, чтобы удалить открытый профиль предмета.': [
    'Stop the session to delete the open workspace.',
    'Зупиніть сесію, щоб видалити відкритий профіль предмета.',
    '请先停止会话再删除当前工作区。'
  ],
  'Удалить все файлы, задание и заметки этого профиля?': [
    'Delete all files, the assignment and the notes of this workspace?',
    'Видалити всі файли, завдання й нотатки цього профілю?',
    '删除此工作区的所有文件、作业和笔记？'
  ],
  'Стиль ответов и заметки': ['Answer style and notes', 'Стиль відповідей і нотатки', '回答风格与笔记'],
  'Материалы профиля': ['Workspace materials', 'Матеріали профілю', '工作区资料'],
  Предмет: ['Subject', 'Предмет', '科目'],
  // renderer/dashboard/DrillPage, main/drill: the pre-defense drill
  Базовый: ['Basic', 'Базове', '基础'],
  Глубже: ['Deeper', 'Глибше', '深入'],
  'С подвохом': ['Tricky', 'З підступом', '刁钻'],
  'Прогон перед защитой': ['Pre-defense drill', 'Прогін перед захистом', '答辩前演练'],
  '🎯 Прогон перед защитой': ['🎯 Pre-defense drill', '🎯 Прогін перед захистом', '🎯 答辩前演练'],
  '🎯 Прогнать по вопросам преподавателя': ['🎯 Drill me on the professor’s questions', '🎯 Прогнати по питаннях викладача', '🎯 用老师的问题演练'],
  'Вопросы, которые преподаватель скорее всего задаст по вашим файлам и заданию, — от базовых до каверзных, с короткими ответами вслух. Сначала попробуйте ответить сами, потом откройте ответ.':
    [
      'The questions your professor is most likely to ask about your files and assignment, from basic to tricky, with short answers to say out loud. Try to answer on your own first, then open the answer.',
      'Питання, які викладач найімовірніше поставить за вашими файлами й завданням, — від базових до каверзних, з короткими відповідями вголос. Спершу спробуйте відповісти самі, потім відкрийте відповідь.',
      '老师最可能针对你的文件和作业提出的问题——从基础到刁钻，并附有可以直接说出口的简短回答。先自己试着回答，再展开答案。'
    ],
  'Готовлю вопросы… {s} с': ['Preparing questions… {s} s', 'Готую питання… {s} с', '正在准备问题… {s} 秒'],
  'Сначала добавьте код, отчёт или текст задания — вопросы строятся по ним.': [
    'Add your code, report or assignment text first — the questions are built from them.',
    'Спершу додайте код, звіт або текст завдання — питання будуються за ними.',
    '请先添加代码、报告或作业文本——问题将据此生成。'
  ],
  'Здесь появятся 5–7 вопросов с ответами.': [
    '5–7 questions with answers will appear here.',
    'Тут з’являться 5–7 питань із відповідями.',
    '这里将显示 5–7 个问题及答案。'
  ],
  'Вопросы преподавателя': ['Professor’s questions', 'Питання викладача', '老师的问题'],
  'Свернуть все': ['Collapse all', 'Згорнути всі', '全部收起'],
  'Раскрыть все': ['Expand all', 'Розгорнути всі', '全部展开'],
  'Копировать как Markdown': ['Copy as Markdown', 'Копіювати як Markdown', '复制为 Markdown'],
  'Файлы, задание, режим или язык изменились после этого прогона — запустите его снова, чтобы вопросы им соответствовали.': [
    'Your files, assignment, mode or language changed after this drill — run it again so the questions match them.',
    'Файли, завдання, режим або мова змінилися після цього прогону — запустіть його знову, щоб питання їм відповідали.',
    '本次演练之后，文件、作业、模式或语言已更改——请重新运行，让问题与之相符。'
  ],
  'Где это в материалах': ['Where this is in your materials', 'Де це в матеріалах', '在资料中的位置'],
  'Прогон уже готовится — дождитесь его или отмените.': [
    'A drill is already being prepared — wait for it or cancel it.',
    'Прогін уже готується — дочекайтеся його або скасуйте.',
    '演练正在准备中——请等待或取消。'
  ],
  'Добавьте файлы, задание или заметки — без них не из чего готовить вопросы.': [
    'Add files, the assignment or notes — without them there is nothing to make questions from.',
    'Додайте файли, завдання або нотатки — без них немає з чого готувати питання.',
    '请添加文件、作业或笔记——没有它们就无法生成问题。'
  ],
  'Модель ответила не в том формате — запустите прогон ещё раз или выберите другую модель.': [
    'The model answered in the wrong format — run the drill again or choose another model.',
    'Модель відповіла не в тому форматі — запустіть прогін ще раз або виберіть іншу модель.',
    '模型返回的格式不正确——请重新运行演练或选择其他模型。'
  ],
  'Остановите сессию, чтобы запустить прогон.': ['Stop the session to run the drill.', 'Зупиніть сесію, щоб запустити прогін.', '请先停止会话再开始演练。'],
  // renderer/lib/defense: the spoken teleprompter
  '🗣 Живая речь / Суфлёр': ['🗣 Live speech / Teleprompter', '🗣 Жива мова / Суфлер', '🗣 口语 / 提词器'],
  'Ответы пишутся живой речью для чтения вслух: короткие абзацы, ключевые термины жирным, крупный контрастный шрифт.': [
    'Answers are written as speech to read aloud: short paragraphs, key terms in bold, large high-contrast type.',
    'Відповіді пишуться живою мовою для читання вголос: короткі абзаци, ключові терміни жирним, великий контрастний шрифт.',
    '回答以口语写出，便于朗读：短段落、关键术语加粗、大号高对比度字体。'
  ],
  // renderer/dashboard/Live: why a question was taken
  уточнение: ['follow-up', 'уточнення', '追问'],
  'задача по коду': ['coding task', 'задача з коду', '编程题'],
  'про экран': ['about the screen', 'про екран', '关于屏幕'],
  // Capri Academy: the Telegram sign-in, the account and the library sync
  Аккаунт: ['Account', 'Акаунт', '账户'],
  'Аккаунт Capri Academy': ['Capri Academy account', 'Акаунт Capri Academy', 'Capri Academy 账户'],
  'Библиотека ещё не синхронизирована.': ['The library has not been synced yet.', 'Бібліотеку ще не синхронізовано.', '资料库尚未同步。'],
  'Введите @username, номер телефона или Telegram ID': [
    'Enter your @username, phone number or Telegram ID',
    'Введіть @username, номер телефону або Telegram ID',
    '请输入 @username、电话号码或 Telegram ID'
  ],
  'в материалах': ['in materials', 'у матеріалах', '已在资料中'],
  'Войдите через Telegram': ['Sign in with Telegram', 'Увійдіть через Telegram', '请通过 Telegram 登录'],
  'Войдите через Telegram: ответы и прогон доступны с Capri Academy Pro': [
    'Sign in with Telegram: answers and the drill need Capri Academy Pro',
    'Увійдіть через Telegram: відповіді та прогін доступні з Capri Academy Pro',
    '请通过 Telegram 登录：回答和演练需要 Capri Academy Pro'
  ],
  'Время запроса истекло — начните вход ещё раз.': [
    'The request has expired — start signing in again.',
    'Час запиту минув — почніть вхід ще раз.',
    '请求已过期 — 请重新登录。'
  ],
  'Вход отклонён в Telegram.': ['The sign-in was declined in Telegram.', 'Вхід відхилено в Telegram.', '登录已在 Telegram 中被拒绝。'],
  'Вход через Telegram': ['Sign in with Telegram', 'Вхід через Telegram', '通过 Telegram 登录'],
  'Вы вышли из аккаунта.': ['You have signed out.', 'Ви вийшли з акаунта.', '你已退出登录。'],
  'Выйти? Библиотека Capri Academy будет удалена с этого компьютера.': [
    'Log out? The Capri Academy library will be deleted from this computer.',
    'Вийти? Бібліотеку Capri Academy буде видалено з цього комп’ютера.',
    '要退出吗？Capri Academy 资料库将从这台电脑中删除。'
  ],
  'Выйти из аккаунта': ['Log Out', 'Вийти з акаунта', '退出登录'],
  'Вы не вошли в аккаунт.': ['You are not signed in.', 'Ви не ввійшли в акаунт.', '你尚未登录。'],
  'Добавить «{name}» в пространство': ['Add “{name}” to the workspace', 'Додати «{name}» до простору', '将“{name}”添加到工作区'],
  'Запрос действует ещё {s} с': ['The request expires in {s} s', 'Запит дійсний ще {s} с', '请求还有 {s} 秒有效'],
  'Запрос отправлен в Telegram: откройте бота и нажмите «✅ Підтвердити вхід».': [
    'The request was sent to Telegram: open the bot and press the ✅ confirm button.',
    'Запит надіслано в Telegram: відкрийте бота й натисніть «✅ Підтвердити вхід».',
    '请求已发送到 Telegram：打开机器人并点击 ✅ 确认按钮。'
  ],
  'Или отправьте запрос на свой аккаунт:': ['Or send a request to your account:', 'Або надішліть запит на свій акаунт:', '或者向你的账户发送请求：'],
  'Код на экране компьютера': ['Code on the computer screen', 'Код на екрані комп’ютера', '电脑屏幕上的代码'],
  Конфиденциальность: ['Privacy', 'Конфіденційність', '隐私'],
  Лекции: ['Lectures', 'Лекції', '讲义'],
  'Лекции, скилы, шпаргалки и тесты из бота Capri Academy. Добавьте нужные файлы в это пространство — они станут материалами для ответов.': [
    'Lectures, skills, cheat sheets and tests from the Capri Academy bot. Add the files you need to this workspace — they become materials for answers.',
    'Лекції, скіли, шпаргалки й тести з бота Capri Academy. Додайте потрібні файли в цей простір — вони стануть матеріалами для відповідей.',
    '来自 Capri Academy 机器人的讲义、技能、速查表和测试。把需要的文件添加到此工作区 — 它们将成为回答的资料。'
  ],
  'Нет связи с Capri Academy — проверьте интернет': [
    'Cannot reach Capri Academy — check the internet connection',
    'Немає зв’язку з Capri Academy — перевірте інтернет',
    '无法连接 Capri Academy — 请检查网络'
  ],
  'Номер телефона работает, когда вы поделились им с ботом (команда /copilot).': [
    'A phone number works once you have shared it with the bot (the /copilot command).',
    'Номер телефону працює, коли ви поділилися ним із ботом (команда /copilot).',
    '电话号码在你通过机器人分享后才可用（/copilot 命令）。'
  ],
  'Нужен вход через Telegram (Capri Academy Pro)': [
    'Sign-in with Telegram required (Capri Academy Pro)',
    'Потрібен вхід через Telegram (Capri Academy Pro)',
    '需要通过 Telegram 登录（Capri Academy Pro）'
  ],
  'Нужно обновить подписку': ['Subscription needs a refresh', 'Потрібно оновити підписку', '需要刷新订阅'],
  Обновить: ['Update', 'Оновити', '更新'],
  'Обновить подписку': ['Refresh Subscription', 'Оновити підписку', '刷新订阅'],
  'Ответ сервера не прошёл проверку подписи — вход не выполнен.': [
    'The server answer failed the signature check — you are not signed in.',
    'Відповідь сервера не пройшла перевірку підпису — вхід не виконано.',
    '服务器响应未通过签名验证 — 未登录。'
  ],
  'Ответ Capri Academy не распознан': ['Could not read the Capri Academy answer', 'Відповідь Capri Academy не розпізнано', '无法识别 Capri Academy 的响应'],
  'Открыть Telegram': ['Open Telegram', 'Відкрити Telegram', '打开 Telegram'],
  'Отправить запрос в Telegram': ['Send a request to Telegram', 'Надіслати запит у Telegram', '向 Telegram 发送请求'],
  'Офлайн-режим: вход через Telegram недоступен': [
    'Offline mode: signing in with Telegram is not available',
    'Офлайн-режим: вхід через Telegram недоступний',
    '离线模式：无法通过 Telegram 登录'
  ],
  Подписка: ['Subscription', 'Підписка', '订阅'],
  'Подписка обновлена': ['Subscription refreshed', 'Підписку оновлено', '订阅已刷新'],
  'Подписка Pro закончилась — продлите её в боте и нажмите «Обновить подписку».': [
    'Your Pro plan has ended — renew it in the bot and press “Refresh Subscription”.',
    'Підписка Pro закінчилася — продовжте її в боті й натисніть «Оновити підписку».',
    'Pro 订阅已到期 — 请在机器人中续订，然后点击“刷新订阅”。'
  ],
  'Подтвердите вход в Telegram-боте...': [
    'Confirm the sign-in in the Telegram bot...',
    'Підтвердіть вхід у Telegram-боті...',
    '请在 Telegram 机器人中确认登录...'
  ],
  'Подтверждайте вход, только если в боте тот же код.': [
    'Confirm only if the bot shows the same code.',
    'Підтверджуйте вхід, лише якщо в боті той самий код.',
    '只有当机器人显示相同代码时才确认登录。'
  ],
  'Подтверждение действует до {date}; приложение обновляет его само.': [
    'The confirmation is valid until {date}; the app renews it on its own.',
    'Підтвердження дійсне до {date}; застосунок оновлює його сам.',
    '确认有效期至 {date}；应用会自动续期。'
  ],
  'Подтверждение подписки устарело — обновите его (нужен интернет).': [
    'The subscription check is out of date — refresh it (internet needed).',
    'Підтвердження підписки застаріло — оновіть його (потрібен інтернет).',
    '订阅确认已过期 — 请刷新（需要联网）。'
  ],
  'Последняя синхронизация: {date}': ['Last sync: {date}', 'Остання синхронізація: {date}', '上次同步：{date}'],
  'Сервер Capri Academy вернул ошибку (HTTP {status})': [
    'The Capri Academy server returned an error (HTTP {status})',
    'Сервер Capri Academy повернув помилку (HTTP {status})',
    'Capri Academy 服务器返回错误（HTTP {status}）'
  ],
  'Сервер Capri Academy отклонил подключение (HTTP {status})': [
    'The Capri Academy server refused the connection (HTTP {status})',
    'Сервер Capri Academy відхилив підключення (HTTP {status})',
    'Capri Academy 服务器拒绝了连接（HTTP {status}）'
  ],
  'Сессия завершена — войдите снова.': ['The session has ended — sign in again.', 'Сесію завершено — увійдіть знову.', '会话已结束 — 请重新登录。'],
  'Синхронизация с Capri Academy': ['Sync from Capri Academy', 'Синхронізація з Capri Academy', '从 Capri Academy 同步'],
  'Синхронизировано: лекции — {l}, скилы — {s}, шпаргалки и тесты — {w}': [
    'Synced: lectures — {l}, skills — {s}, cheat sheets and tests — {w}',
    'Синхронізовано: лекції — {l}, скіли — {s}, шпаргалки й тести — {w}',
    '已同步：讲义 {l}，技能 {s}，速查表和测试 {w}'
  ],
  Синхронизировать: ['Sync', 'Синхронізувати', '同步'],
  'Синхронизирую…': ['Syncing…', 'Синхронізую…', '正在同步…'],
  Скилы: ['Skills', 'Скіли', '技能'],
  'Слишком много запросов на вход — подождите 10 минут или войдите кнопкой Telegram': [
    'Too many sign-in requests — wait 10 minutes or use the Telegram button',
    'Забагато запитів на вхід — зачекайте 10 хвилин або увійдіть кнопкою Telegram',
    '登录请求过多 — 请等待 10 分钟或使用 Telegram 按钮登录'
  ],
  Тесты: ['Tests', 'Тести', '测试'],
  'Файла уже нет в библиотеке — синхронизируйте её ещё раз': [
    'This file is no longer in the library — sync it again',
    'Цього файлу вже немає в бібліотеці — синхронізуйте її ще раз',
    '该文件已不在资料库中 — 请重新同步'
  ],
  Шпаргалки: ['Cheat sheets', 'Шпаргалки', '速查表'],
  'Этот аккаунт не найден в боте. Откройте бота кнопкой ниже — запрос придёт туда.': [
    'This account was not found in the bot. Open the bot with the button below — the request will arrive there.',
    'Цей акаунт не знайдено в боті. Відкрийте бота кнопкою нижче — запит прийде туди.',
    '机器人中找不到此账户。请用下方按钮打开机器人 — 请求会发送到那里。'
  ],
  'Capri Academy не ответила вовремя': ['Capri Academy did not answer in time', 'Capri Academy не відповіла вчасно', 'Capri Academy 未及时响应'],
  'ID {id}': ['ID {id}', 'ID {id}', 'ID {id}'],
  '«{name}» добавлен в материалы': ['“{name}” was added to the materials', '«{name}» додано до матеріалів', '“{name}”已添加到资料'],
  'Pro активна до {date}': ['Pro active until {date}', 'Pro активна до {date}', 'Pro 有效期至 {date}'],
  'Telegram не доставил запрос. Откройте бота кнопкой ниже.': [
    'Telegram did not deliver the request. Open the bot with the button below.',
    'Telegram не доставив запит. Відкрийте бота кнопкою нижче.',
    'Telegram 未送达请求。请用下方按钮打开机器人。'
  ],
  'Telegram открыт: запустите бота (кнопка «Start»), затем нажмите «✅ Підтвердити вхід».': [
    'Telegram is open: start the bot (the “Start” button), then press the ✅ confirm button.',
    'Telegram відкрито: запустіть бота (кнопка «Start»), потім натисніть «✅ Підтвердити вхід».',
    'Telegram 已打开：启动机器人（“Start”按钮），然后点击 ✅ 确认按钮。'
  ],
  'Telegram сейчас недоступен — попробуйте через минуту': [
    'Telegram is not available right now — try again in a minute',
    'Telegram зараз недоступний — спробуйте за хвилину',
    'Telegram 暂时不可用 — 请一分钟后再试'
  ],
  'Telegram: @username, номер телефона или ID': [
    'Telegram: @username, phone number or ID',
    'Telegram: @username, номер телефону або ID',
    'Telegram：@username、电话号码或 ID'
  ],
  '@username или номер телефона': ['@username or phone number', '@username або номер телефону', '@username 或电话号码'],
  // Capri CoPilot desk: Start test-drive vs Pro, Studio, defense
  'Вставьте вопрос преподавателя': ["Paste the professor's question", 'Встав питання викладача', '粘贴老师的问题'],
  'Работа не найдена': ['Work not found', 'Роботу не знайдено', '未找到该作业'],
  'Студия сейчас недоступна': ['The Studio is unavailable right now', 'Студія зараз недоступна', '工作室暂时不可用'],
  'Студия Capri': ['Capri Studio', 'Студія Capri', 'Capri 工作室'],
  'Защита работы (CoPilot)': ['Work defense (CoPilot)', 'Захист роботи (CoPilot)', '作业答辩（CoPilot）'],
  'Start активен до {date}': ['Start active until {date}', 'Start активний до {date}', 'Start 有效期至 {date}'],
  'Открыть Профиль': ['Open Profile', 'Відкрити Профіль', '打开个人资料'],
  'Пошаговые решения в неделю': ['Step-by-step solutions per week', 'Покрокових розвʼязків на тиждень', '每周分步解答'],
  'Быстрые ответы в неделю': ['Quick answers per week', 'Швидких відповідей на тиждень', '每周快速回答'],
  'Новые файлы в неделю': ['New files per week', 'Нових файлів на тиждень', '每周新文件'],
  'Файлов в предмете': ['Files per subject', 'Файлів у предметі', '每门课程的文件'],
  'Переход на Pro': ['Upgrade to Pro', 'Перехід на Pro', '升级到 Pro'],
  'Start + ключи': ['Start + keys', 'Start + ключі', 'Start + 密钥'],
  'Pro + ключи': ['Pro + keys', 'Pro + ключі', 'Pro + 密钥'],
  'Даже Start с обоими ключами меньше, чем Pro без ключей. Доплата разницы +250 ⭐️ — в боте: Баланс → Pro до конца Start.': [
    'Even Start with both keys gives less than Pro without keys. Pay the difference of +250 ⭐️ in the bot: Balance → Pro until the end of Start.',
    'Навіть Start з обома ключами менший за Pro без ключів. Доплата різниці +250 ⭐️ — у боті: Баланс → Pro до кінця Start.',
    '即使 Start 加两个密钥也少于不带密钥的 Pro。在机器人中补差价 +250 ⭐️：余额 → Pro 直到 Start 结束。'
  ],
  'Перейти на Pro за +250 ⭐️ в Telegram': [
    'Upgrade to Pro for +250 ⭐️ in Telegram',
    'Перейти на Pro за +250 ⭐️ у Telegram',
    '在 Telegram 中以 +250 ⭐️ 升级到 Pro'
  ],
  'Не получилось — попробуйте ещё раз': ['That did not work — try again', 'Не вийшло — спробуй ще раз', '未成功 — 请重试'],
  'Скопировано в буфер обмена': ['Copied to the clipboard', 'Скопійовано в буфер обміну', '已复制到剪贴板'],
  'Подготовка к защите': ['Defense preparation', 'Підготовка до захисту', '答辩准备'],
  'PDF сохранён: {path}': ['PDF saved: {path}', 'PDF збережено: {path}', 'PDF 已保存：{path}'],
  'Защита работы': ['Work defense', 'Захист роботи', '作业答辩'],
  'Мои готовые работы': ['My finished works', 'Мої готові роботи', '我的已完成作业'],
  'Загружаю…': ['Loading…', 'Завантажую…', '加载中…'],
  'Готовых работ пока нет — решите задание в Студии, и оно появится здесь.': [
    'No finished works yet — solve a task in the Studio and it will appear here.',
    'Готових робіт поки немає — розвʼяжи завдання в Студії, і воно зʼявиться тут.',
    '还没有已完成的作业 — 在工作室中解题后会显示在这里。'
  ],
  Работа: ['Work', 'Робота', '作业'],
  'Выберите работу': ['Choose a work', 'Вибери роботу', '选择作业'],
  'Доступно на Pro': ['Available on Pro', 'Доступно на Pro', 'Pro 可用'],
  'Импорт в контекст': ['Import into context', 'Імпорт у контекст', '导入上下文'],
  'Вопрос преподавателя': ["Professor's question", 'Питання викладача', '老师的问题'],
  'Думаю…': ['Thinking…', 'Думаю…', '思考中…'],
  Объяснить: ['Explain', 'Пояснити', '解释'],
  'Карточка-подсказка': ['Cue card', 'Картка-підказка', '提示卡'],
  'Быстрые подсказки на защите': ['Quick defense cues', 'Швидкі підказки на захисті', '答辩快速提示'],
  'Сгенерировать 10 вопросов преподавателя по этой работе': [
    'Generate 10 professor questions about this work',
    'Згенерувати 10 питань викладача по цій роботі',
    '根据此作业生成 10 个老师的问题'
  ],
  'Шпаргалка PDF': ['PDF cheat sheet', 'Шпаргалка PDF', 'PDF 速查表'],
  'Открыть тарифы в боте': ['Open plans in the bot', 'Відкрити тарифи в боті', '在机器人中打开套餐'],
  Чат: ['Chat', 'Чат', '聊天'],
  Предметы: ['Subjects', 'Предмети', '课程'],
  Баланс: ['Balance', 'Баланс', '余额'],
  Профиль: ['Profile', 'Профіль', '个人资料'],
  'Открываю Студию…': ['Opening the Studio…', 'Відкриваю Студію…', '正在打开工作室…'],
  'Работа (PDF, DOCX, MD, TXT)': ['Work (PDF, DOCX, MD, TXT)', 'Робота (PDF, DOCX, MD, TXT)', '作业（PDF、DOCX、MD、TXT）'],
  'Нужен файл .pdf, .docx, .md или .txt': [
    'A .pdf, .docx, .md or .txt file is needed',
    'Потрібен файл .pdf, .docx, .md або .txt',
    '需要 .pdf、.docx、.md 或 .txt 文件'
  ],
  'Не удалось прочитать файл': ['Could not read the file', 'Не вдалося прочитати файл', '无法读取文件'],
  'Сессия суфлёра не найдена — нажмите «Старт суфлёра»': [
    'The prompter session was not found — press «Start prompter»',
    'Сесію суфлера не знайдено — натисни «Старт суфлера»',
    '未找到提词会话——请点击「启动提词」'
  ],
  'Это функция Capri Cloud — войдите через Telegram': [
    'This is a Capri Cloud feature — sign in with Telegram',
    'Це функція Capri Cloud — увійди через Telegram',
    '这是 Capri Cloud 功能——请通过 Telegram 登录'
  ],
  Режим: ['Mode', 'Режим', '模式'],
  '🛡 Суфлёр и Защита (CoPilot)': ['🛡 Prompter & Defense (CoPilot)', '🛡 Суфлер та Захист (CoPilot)', '🛡 提词与答辩（CoPilot）'],
  '💬 Студия Capri': ['💬 Capri Studio', '💬 Студія Capri', '💬 Capri 工作室'],
  'Free · тест-драйв 5 подсказок в неделю': ['Free · test-drive, 5 prompts a week', 'Free · тест-драйв 5 підказок на тиждень', 'Free · 试用，每周 5 次提示'],
  '☁️ Войти через Telegram (Capri Cloud)': [
    '☁️ Sign in with Telegram (Capri Cloud)',
    '☁️ Увійти через Telegram (Capri Cloud)',
    '☁️ 通过 Telegram 登录（Capri Cloud）'
  ],
  'Тест-драйв суфлёра: {n} из {m} подсказок на этой неделе': [
    'Prompter test-drive: {n} of {m} prompts this week',
    'Тест-драйв суфлера: {n} з {m} підказок цього тижня',
    '提词试用：本周 {m} 次中剩 {n} 次'
  ],
  'Доступно для суфлёра: {n} запросов ({shared} общий банк + {reserve} резерв CoPilot)': [
    'Available for the prompter: {n} requests ({shared} shared bank + {reserve} CoPilot reserve)',
    'Доступно для суфлера: {n} запитів ({shared} спільний банк + {reserve} резерв CoPilot)',
    '提词可用：{n} 次请求（{shared} 共享额度 + {reserve} CoPilot 预留）'
  ],
  '+ {n} бонусных': ['+ {n} bonus', '+ {n} бонусних', '+ {n} 次奖励'],
  'Запросы суфлёра': ['Prompter requests', 'Запити суфлера', '提词请求'],
  'Суфлёр CoPilot в неделю': ['CoPilot prompter per week', 'Суфлер CoPilot на тиждень', '每周 CoPilot 提词'],
  'Capri Cloud': ['Capri Cloud', 'Capri Cloud', 'Capri Cloud'],
  'Эта функция работает в Capri Cloud: Студия, синхронизация готовых работ, папки предметов с поиском по конспектам, Профиль и недельный банк запросов.': [
    'This works in Capri Cloud: the Studio, sync of ready works, subject folders with search in your notes, the Profile and the weekly request bank.',
    'Це працює в Capri Cloud: Студія, синхронізація готових робіт, папки предметів із пошуком по конспектах, Профіль і тижневий банк запитів.',
    '此功能在 Capri Cloud 中可用：工作室、已完成作业同步、可检索笔记的科目文件夹、个人资料和每周请求额度。'
  ],
  'Free — бесплатный тест-драйв: 5 подсказок суфлёра в неделю': [
    'Free — free test-drive: 5 prompter prompts a week',
    'Free — безкоштовний тест-драйв: 5 підказок суфлера на тиждень',
    'Free——免费试用：每周 5 次提词'
  ],
  '⭐ Start — 250 ⭐️ в месяц: общий банк для чата и суфлёра + резервы': [
    '⭐ Start — 250 ⭐️ a month: a shared bank for chat and prompter + reserves',
    '⭐ Start — 250 ⭐️ на місяць: спільний банк для чату й суфлера + резерви',
    '⭐ Start——每月 250 ⭐️：聊天和提词共享额度 + 预留'
  ],
  '🚀 Pro — 500 ⭐️ в месяц: максимальные лимиты, авто-импорт работ, PDF-шпаргалки': [
    '🚀 Pro — 500 ⭐️ a month: the highest limits, auto-import of works, PDF cheat sheets',
    '🚀 Pro — 500 ⭐️ на місяць: максимальні ліміти, авто-імпорт робіт, PDF-шпаргалки',
    '🚀 Pro——每月 500 ⭐️：最高额度、自动导入作业、PDF 速查表'
  ],
  'Остаться в локальном режиме': ['Stay in local mode', 'Залишитися в локальному режимі', '留在本地模式'],
  '💻 Локальный режим: распознавание речи Whisper работает на этом компьютере, ответы пишет ваш собственный ключ ИИ. Серверы Capri не используются.': [
    '💻 Local mode: Whisper speech recognition runs on this computer and your own AI key writes the answers. Capri servers are not used.',
    '💻 Локальний режим: розпізнавання мовлення Whisper працює на цьому компʼютері, відповіді пише твій власний ключ ШІ. Сервери Capri не використовуються.',
    '💻 本地模式：Whisper 语音识别在本机运行，由你自己的 AI 密钥生成回答。不使用 Capri 服务器。'
  ],
  '💻 Локальный режим: распознавание речи Whisper работает сразу, но для ответов ИИ нужен ваш собственный API-ключ (OpenAI, Anthropic, Gemini или локальный Ollama / LM Studio).':
    [
      '💻 Local mode: Whisper speech recognition works right away, but AI answers need your own API key (OpenAI, Anthropic, Gemini or a local Ollama / LM Studio).',
      '💻 Локальний режим: розпізнавання мовлення Whisper працює одразу, але для відповідей ШІ потрібен твій власний API-ключ (OpenAI, Anthropic, Gemini або локальний Ollama / LM Studio).',
      '💻 本地模式：Whisper 语音识别可直接使用，但 AI 回答需要你自己的 API 密钥（OpenAI、Anthropic、Gemini 或本地 Ollama / LM Studio）。'
    ],
  'Добавить свой ключ': ['Add your own key', 'Додати свій ключ', '添加自己的密钥'],
  'Защита завершена — текст работы удалён с сервера': [
    'Defense finished — the work text was deleted from the server',
    'Захист завершено — текст роботи видалено з сервера',
    '答辩已结束——作业文本已从服务器删除'
  ],
  'Вопрос слишком короткий — добавьте пару слов': [
    'The question is too short — add a few words',
    'Питання надто коротке — додай кілька слів',
    '问题太短——请多加几个词'
  ],
  'Работа «{name}» загружена — скопируйте её в файл или используйте как шпаргалку': [
    'The work «{name}» is loaded — copy it into a file or use it as a cheat sheet',
    'Роботу «{name}» завантажено — скопіюй її у файл або використай як шпаргалку',
    '作业「{name}」已加载——可复制到文件或用作速查表'
  ],
  'Живой суфлёр': ['Live prompter', 'Живий суфлер', '实时提词'],
  'Прикрепите свою работу (.pdf, .docx, .md, .txt): текст читается на этом компьютере, сервер хранит его 90 минут и добавляет конспекты выбранного предмета.': [
    'Attach your work (.pdf, .docx, .md, .txt): the text is read on this computer, the server keeps it for 90 minutes and adds the notes of the chosen subject.',
    'Прикріпи свою роботу (.pdf, .docx, .md, .txt): текст читається на цьому компʼютері, сервер зберігає його 90 хвилин і додає конспекти обраного предмета.',
    '附上你的作业（.pdf、.docx、.md、.txt）：文本在本机读取，服务器保存 90 分钟并加入所选科目的笔记。'
  ],
  'Без предмета': ['No subject', 'Без предмета', '无科目'],
  '▶ Старт суфлёра': ['▶ Start prompter', '▶ Старт суфлера', '▶ 启动提词'],
  '⏹ Завершить защиту': ['⏹ Finish the defense', '⏹ Завершити захист', '⏹ 结束答辩'],
  'Сессия активна до {time}': ['The session is active until {time}', 'Сесія активна до {time}', '会话有效至 {time}'],
  'работа длинная: в контексте первые и последние 16 000 символов': [
    'the work is long: the context holds the first and the last 16,000 characters',
    'робота довга: у контексті перші й останні 16 000 символів',
    '作业较长：上下文包含开头和结尾共 16,000 个字符'
  ],
  'Отвечать на вопросы из живой сессии автоматически': [
    'Answer questions from the live session automatically',
    'Відповідати на питання з живої сесії автоматично',
    '自动回答实时会话中的问题'
  ],
  'Сначала нажмите «Старт суфлёра» и прикрепите работу.': [
    'First press «Start prompter» and attach your work.',
    'Спершу натисни «Старт суфлера» і прикріпи роботу.',
    '请先点击「启动提词」并附上作业。'
  ],
  'Текст работы': ['Work text', 'Текст роботи', '作业文本'],
  'Тариф в боте закончился. Оформите Start или Pro в боте (Баланс) и войдите снова — или продолжайте на бесплатном тест-драйве.': [
    'The plan in the bot has ended. Get Start or Pro in the bot (Balance) and sign in again — or go on with the free test-drive.',
    'Тариф у боті закінчився. Оформи Start або Pro в боті (Баланс) і увійди знову — або продовжуй на безкоштовному тест-драйві.',
    '机器人中的套餐已到期。请在机器人中（余额）开通 Start 或 Pro 后重新登录，或继续使用免费试用。'
  ],
  '🔒 Конфиденциальность. Capri Cloud: текст вашей работы хранится на сервере Capri 90 минут (или до «Завершить защиту»), каждый ответ отправляет только вопрос; ответ пишет ваш ключ Azure или модель Capri. Локальный режим: распознавание речи и все данные остаются на этом компьютере, ответы идут напрямую к вашему провайдеру ИИ, серверы Capri не используются. Не передавайте доступ к своему Telegram или к сессии CoPilot другим людям.':
    [
      '🔒 Privacy. Capri Cloud: the text of your work stays on the Capri server for 90 minutes (or until «Finish the defense»), and each answer sends only the question; your Azure key or a Capri model writes the answer. Local mode: speech recognition and all data stay on this computer, answers go straight to your AI provider, Capri servers are not used. Do not share access to your Telegram or your CoPilot session with other people.',
      '🔒 Конфіденційність. Capri Cloud: текст твоєї роботи зберігається на сервері Capri 90 хвилин (або до «Завершити захист»), кожна відповідь надсилає лише питання; відповідь пише твій ключ Azure або модель Capri. Локальний режим: розпізнавання мовлення і всі дані залишаються на цьому компʼютері, відповіді йдуть напряму до твого провайдера ШІ, сервери Capri не використовуються. Не передавай доступ до свого Telegram або сесії CoPilot іншим людям.',
      '🔒 隐私。Capri Cloud：你的作业文本在 Capri 服务器上保存 90 分钟（或直到「结束答辩」），每次回答只发送问题；回答由你的 Azure 密钥或 Capri 模型生成。本地模式：语音识别和所有数据都留在本机，回答直接发送到你的 AI 提供商，不使用 Capri 服务器。请勿与他人共享你的 Telegram 或 CoPilot 会话。'
    ],
  'Выберите, как работать: Capri Cloud (вход через Telegram, бесплатный тест-драйв 5 подсказок в неделю, тарифы Start и Pro) или локально со своим ключом ИИ — без сервера и без входа.':
    [
      'Choose how to work: Capri Cloud (sign in with Telegram, a free test-drive of 5 prompts a week, Start and Pro plans) or locally with your own AI key — no server and no sign-in.',
      'Обери, як працювати: Capri Cloud (вхід через Telegram, безкоштовний тест-драйв 5 підказок на тиждень, тарифи Start і Pro) або локально зі своїм ключем ШІ — без сервера і без входу.',
      '选择使用方式：Capri Cloud（通过 Telegram 登录，每周 5 次免费试用提示，Start 和 Pro 套餐）或使用自己的 AI 密钥本地运行——无需服务器、无需登录。'
    ],
  '💻 Запустить локально (Offline / BYOK)': ['💻 Run locally (Offline / BYOK)', '💻 Запустити локально (Offline / BYOK)', '💻 本地运行（离线 / 自带密钥）'],
  'Локально: Whisper распознаёт речь на этом компьютере сразу, для ответов ИИ нужен ваш собственный API-ключ. Облачные вкладки будут закрыты замком.': [
    'Locally: Whisper recognizes speech on this computer right away; AI answers need your own API key. The cloud tabs will be locked.',
    'Локально: Whisper розпізнає мовлення на цьому компʼютері одразу, для відповідей ШІ потрібен твій власний API-ключ. Хмарні вкладки будуть закриті замком.',
    '本地：Whisper 立即在本机识别语音，AI 回答需要你自己的 API 密钥。云端标签页将被锁定。'
  ]
}
