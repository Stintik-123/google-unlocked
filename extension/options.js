(function () {
  'use strict';
  const api = globalThis.browser ?? chrome;

  const { parseDomainList, HISTORY_KEY, SHARED_KEY } = globalThis.GoogleUnlocked;

  const I18N = {
    ru: {
      lang: 'Язык интерфейса',
      auto: 'Авто',
      hint: 'Необязательно. С токеном исследователя Lumen расширение запрашивает жалобы напрямую (лимит 60 в минуту, без часового) и показывает полные URL.',
      label: 'Токен Lumen',
      save: 'Сохранить',
      saved: 'Сохранено',
      link: 'Получить токен на lumendatabase.org',
      autoCaptcha: 'Автоматически решать reCAPTCHA Lumen локальными моделями',
      extensionNote: 'Один раз установите локальный обработчик командой из README. ID этого расширения:',
      testModels: 'Проверить модели',
      modelsLoading: 'Загрузка моделей…',
      modelsOk: 'Обе модели готовы к работе',
      modelsFailed: 'Не удалось проверить модели:',
      modelsNotInstalled: 'Автоматическое решение капчи не установлено. Это необязательно: капчу можно пройти руками. Как установить — в README.',
      modelsHintWin: 'Windows: установите обработчик командой native/install.ps1 из папки проекта.',
      modelsHintUnix: 'macOS и Linux: установите обработчик командой bash native/install.sh из папки проекта.',
      modelsHintAndroid: 'На Android автоматическое решение недоступно: капчу можно пройти вручную.',
      trustLegend: 'Рейтинг сайтов',
      trustHint: 'Сайты из репозитория получают рейтинг и сортируются: сначала «в списке сообщества», потом непроверенные, потом спорные и малварь. Отметка «в списке сообщества» — не гарантия безопасности. Добавьте свои домены — они имеют приоритет над общим списком.',
      trusted: 'Отмечать как «в вашем списке»',
      disputed: 'Спорные',
      malware: 'Малварь',
      saveTrust: 'Сохранить список',
      rejected: 'Не сохранено, нужен домен вида example.com:',
      rejectedStored: 'Не учитываются, нужен домен вида example.com:',
      hide: 'Скрывать спорные сайты и малварь в результатах',
      exportLists: 'Экспорт списков',
      importLists: 'Импорт списков',
      imported: 'Списки импортированы',
      importFailed: 'Не удалось импортировать: нужен JSON с полем lists',
      contributionLegend: 'Вклад в общий снапшот',
      contributionHint: 'Кнопка «Поделиться жалобами с сообществом» копирует найденные жалобы в буфер обмена и открывает issue. Счётчик считает нажатия кнопки и хранится только у вас.',
      contributionCount: (n) => `Нажатий «Поделиться»: ${n}`,
      historyLegend: 'Журнал проверок',
      historyHint: 'Локально, только в этом браузере: какие запросы проверялись, сколько жалоб загрузилось и сколько доменов найдено. Последние 100 записей за 90 дней.',
      historyExport: 'Экспорт журнала',
      historyClear: 'Очистить журнал',
      historyEmpty: 'Пока пусто',
    },
    uk: {
      lang: 'Мова інтерфейсу',
      auto: 'Авто',
      hint: 'Необов’язково. З токеном дослідника Lumen розширення запитує скарги напряму (ліміт 60 на хвилину, без годинного) і показує повні URL.',
      label: 'Токен Lumen',
      save: 'Зберегти',
      saved: 'Збережено',
      link: 'Отримати токен на lumendatabase.org',
      autoCaptcha: 'Автоматично розв’язувати reCAPTCHA Lumen локальними моделями',
      extensionNote: 'Один раз установіть локальний обробник командою з README. ID цього розширення:',
      testModels: 'Перевірити моделі',
      modelsLoading: 'Завантаження моделей…',
      modelsOk: 'Обидві моделі готові до роботи',
      modelsFailed: 'Не вдалося перевірити моделі:',
      modelsNotInstalled: 'Автоматичне розв’язання капчі не встановлено. Це необов’язково: капчу можна пройти вручну. Як установити — у README.',
      modelsHintWin: 'Windows: установіть обробник командою native/install.ps1 з папки проєкту.',
      modelsHintUnix: 'macOS і Linux: установіть обробник командою bash native/install.sh з папки проєкту.',
      modelsHintAndroid: 'На Android автоматичне розв’язання недоступне: капчу можна пройти вручну.',
      trustLegend: 'Рейтинг сайтів',
      trustHint: 'Сайти з репозиторію отримують рейтинг і сортуються: спочатку «у списку спільноти», потім неперевірені, потім спірні та малвар. Позначка «у списку спільноти» — не гарантія безпеки. Додайте свої домени — вони мають пріоритет над спільним списком.',
      trusted: 'Позначати як «у вашому списку»',
      disputed: 'Спірні',
      malware: 'Малвар',
      saveTrust: 'Зберегти список',
      rejected: 'Не збережено, потрібен домен на зразок example.com:',
      rejectedStored: 'Не враховуються, потрібен домен на зразок example.com:',
      hide: 'Приховувати спірні сайти та малвар у результатах',
      exportLists: 'Експорт списків',
      importLists: 'Імпорт списків',
      imported: 'Списки імпортовано',
      importFailed: 'Не вдалося імпортувати: потрібен JSON з полем lists',
      contributionLegend: 'Внесок у спільний знімок',
      contributionHint: 'Кнопка «Поділитися скаргами зі спільнотою» копіює знайдені скарги в буфер обміну та відкриває issue. Лічильник рахує натискання кнопки і зберігається лише у вас.',
      contributionCount: (n) => `Натискань «Поділитися»: ${n}`,
      historyLegend: 'Журнал перевірок',
      historyHint: 'Локально, лише в цьому браузері: які запити перевірялися, скільки скарг завантажилося та скільки доменів знайдено. Останні 100 записів за 90 днів.',
      historyExport: 'Експорт журналу',
      historyClear: 'Очистити журнал',
      historyEmpty: 'Поки порожньо',
    },
    en: {
      lang: 'Interface language',
      auto: 'Auto',
      hint: 'Optional. With a Lumen researcher token the extension queries complaints directly (60 per minute, no hourly cap) and shows full URLs.',
      label: 'Lumen token',
      save: 'Save',
      saved: 'Saved',
      link: 'Get a token at lumendatabase.org',
      autoCaptcha: 'Solve Lumen reCAPTCHA automatically with local models',
      extensionNote: 'Install the local handler once with the command from the README. This extension ID:',
      testModels: 'Check models',
      modelsLoading: 'Loading models…',
      modelsOk: 'Both models are ready',
      modelsFailed: 'Could not check the models:',
      modelsNotInstalled: 'Automatic captcha solving is not installed. It is optional: you can pass the captcha by hand. See the README for how to install it.',
      modelsHintWin: 'Windows: install the handler with native/install.ps1 from the project folder.',
      modelsHintUnix: 'macOS and Linux: install the handler with bash native/install.sh from the project folder.',
      modelsHintAndroid: 'Automatic solving is not available on Android: you can pass the captcha by hand.',
      trustLegend: 'Site rating',
      trustHint: 'Sites from the repository get a rating and are sorted: community-listed first, then unverified, then disputed and malware. A community-listed mark is not a guarantee of safety. Add your own domains — they take priority over the shared list.',
      trusted: 'Mark as "in your list"',
      disputed: 'Disputed',
      malware: 'Malware',
      saveTrust: 'Save list',
      rejected: 'Not saved, a domain like example.com is expected:',
      rejectedStored: 'Ignored, a domain like example.com is expected:',
      hide: 'Hide disputed sites and malware in the results',
      exportLists: 'Export lists',
      importLists: 'Import lists',
      imported: 'Lists imported',
      importFailed: 'Import failed: expected JSON with a lists field',
      contributionLegend: 'Contribution to the shared snapshot',
      contributionHint: 'The "Share complaints with the community" button copies the found complaints to the clipboard and opens an issue. The counter counts button presses and is stored only on your side.',
      contributionCount: (n) => `Share pressed: ${n}`,
      historyLegend: 'Check history',
      historyHint: 'Stored locally, in this browser only: which queries were checked, how many complaints loaded and how many domains were found. The last 100 entries over 90 days.',
      historyExport: 'Export history',
      historyClear: 'Clear history',
      historyEmpty: 'Nothing yet',
    },
    es: {
      lang: 'Idioma de la interfaz',
      auto: 'Auto',
      hint: 'Opcional. Con un token de investigador de Lumen la extensión consulta las quejas directamente (60 por minuto, sin límite por hora) y muestra las URL completas.',
      label: 'Token de Lumen',
      save: 'Guardar',
      saved: 'Guardado',
      link: 'Obtener un token en lumendatabase.org',
      autoCaptcha: 'Resolver la reCAPTCHA de Lumen automáticamente con modelos locales',
      extensionNote: 'Instala una vez el manejador local con el comando del README. ID de esta extensión:',
      testModels: 'Comprobar los modelos',
      modelsLoading: 'Cargando modelos…',
      modelsOk: 'Los dos modelos están listos',
      modelsFailed: 'No se pudieron comprobar los modelos:',
      modelsNotInstalled: 'La resolución automática de captchas no está instalada. Es opcional: puedes pasar la captcha a mano. Cómo instalarla está en el README.',
      modelsHintWin: 'Windows: instala el manejador con native/install.ps1 desde la carpeta del proyecto.',
      modelsHintUnix: 'macOS y Linux: instala el manejador con bash native/install.sh desde la carpeta del proyecto.',
      modelsHintAndroid: 'La resolución automática no está disponible en Android: puedes pasar la captcha a mano.',
      trustLegend: 'Clasificación de sitios',
      trustHint: 'Los sitios del repositorio reciben una clasificación y se ordenan: primero «en la lista de la comunidad», luego sin verificar, luego en disputa y malware. La marca «en la lista de la comunidad» no es una garantía de seguridad. Añade tus propios dominios: tienen prioridad sobre la lista compartida.',
      trusted: 'Marcar como «en tu lista»',
      disputed: 'En disputa',
      malware: 'Malware',
      saveTrust: 'Guardar lista',
      rejected: 'No guardado, se espera un dominio como example.com:',
      rejectedStored: 'Se ignoran, se espera un dominio como example.com:',
      hide: 'Ocultar sitios en disputa y malware en los resultados',
      exportLists: 'Exportar listas',
      importLists: 'Importar listas',
      imported: 'Listas importadas',
      importFailed: 'Error al importar: se espera un JSON con el campo lists',
      contributionLegend: 'Aportación al snapshot compartido',
      contributionHint: 'El botón «Compartir quejas con la comunidad» copia las quejas encontradas al portapapeles y abre un issue. El contador cuenta las pulsaciones y se guarda solo en tu equipo.',
      contributionCount: (n) => `Pulsaciones de «Compartir»: ${n}`,
      historyLegend: 'Historial de comprobaciones',
      historyHint: 'Guardado localmente, solo en este navegador: qué búsquedas se comprobaron, cuántas quejas se cargaron y cuántos dominios se encontraron. Las últimas 100 entradas de los últimos 90 días.',
      historyExport: 'Exportar historial',
      historyClear: 'Borrar historial',
      historyEmpty: 'Aún no hay nada',
    },
    de: {
      lang: 'Sprache der Oberfläche',
      auto: 'Auto',
      hint: 'Optional. Mit einem Lumen-Forscher-Token fragt die Erweiterung Beschwerden direkt ab (60 pro Minute, ohne Stundenlimit) und zeigt vollständige URLs.',
      label: 'Lumen-Token',
      save: 'Speichern',
      saved: 'Gespeichert',
      link: 'Token auf lumendatabase.org holen',
      autoCaptcha: 'Lumen-reCAPTCHA automatisch mit lokalen Modellen lösen',
      extensionNote: 'Richte den lokalen Handler einmalig mit dem Befehl aus der README ein. ID dieser Erweiterung:',
      testModels: 'Modelle prüfen',
      modelsLoading: 'Modelle werden geladen…',
      modelsOk: 'Beide Modelle sind bereit',
      modelsFailed: 'Modelle konnten nicht geprüft werden:',
      modelsNotInstalled: 'Die automatische Captcha-Lösung ist nicht installiert. Das ist optional: Die Captcha geht auch von Hand. Wie man sie installiert, steht in der README.',
      modelsHintWin: 'Windows: Richte den Handler mit native/install.ps1 aus dem Projektordner ein.',
      modelsHintUnix: 'macOS und Linux: Richte den Handler mit bash native/install.sh aus dem Projektordner ein.',
      modelsHintAndroid: 'Automatisches Lösen ist auf Android nicht verfügbar: Die Captcha geht auch von Hand.',
      trustLegend: 'Bewertung der Seiten',
      trustHint: 'Seiten aus dem Repository erhalten eine Bewertung und werden sortiert: zuerst „in der Community-Liste“, dann ungeprüft, dann umstritten und Schadsoftware. Die Markierung „in der Community-Liste“ ist keine Sicherheitsgarantie. Eigene Domains haben Vorrang vor der gemeinsamen Liste.',
      trusted: 'Als „in deiner Liste“ markieren',
      disputed: 'Umstritten',
      malware: 'Schadsoftware',
      saveTrust: 'Liste speichern',
      rejected: 'Nicht gespeichert, eine Domain wie example.com wird erwartet:',
      rejectedStored: 'Werden ignoriert, eine Domain wie example.com wird erwartet:',
      hide: 'Umstrittene Seiten und Schadsoftware in den Ergebnissen ausblenden',
      exportLists: 'Listen exportieren',
      importLists: 'Listen importieren',
      imported: 'Listen importiert',
      importFailed: 'Import fehlgeschlagen: ein JSON mit dem Feld lists wird erwartet',
      contributionLegend: 'Beitrag zum gemeinsamen Schnappschuss',
      contributionHint: 'Die Schaltfläche „Beschwerden mit der Community teilen“ kopiert gefundene Beschwerden in die Zwischenablage und öffnet ein Issue. Der Zähler zählt die Klicks und wird nur bei dir gespeichert.',
      contributionCount: (n) => `„Teilen“ gedrückt: ${n}`,
      historyLegend: 'Verlauf der Prüfungen',
      historyHint: 'Nur lokal in diesem Browser gespeichert: welche Anfragen geprüft wurden, wie viele Beschwerden geladen und wie viele Domains gefunden wurden. Die letzten 100 Einträge aus 90 Tagen.',
      historyExport: 'Verlauf exportieren',
      historyClear: 'Verlauf löschen',
      historyEmpty: 'Noch nichts',
    },
    fr: {
      lang: 'Langue de l’interface',
      auto: 'Auto',
      hint: 'Facultatif. Avec un jeton de chercheur Lumen, l’extension interroge les plaintes directement (60 par minute, sans limite horaire) et affiche les URL complètes.',
      label: 'Jeton Lumen',
      save: 'Enregistrer',
      saved: 'Enregistré',
      link: 'Obtenir un jeton sur lumendatabase.org',
      autoCaptcha: 'Résoudre automatiquement la reCAPTCHA de Lumen avec des modèles locaux',
      extensionNote: 'Installez une fois le gestionnaire local avec la commande du README. ID de cette extension :',
      testModels: 'Vérifier les modèles',
      modelsLoading: 'Chargement des modèles…',
      modelsOk: 'Les deux modèles sont prêts',
      modelsFailed: 'Impossible de vérifier les modèles :',
      modelsNotInstalled: 'La résolution automatique des captchas n’est pas installée. C’est facultatif : vous pouvez passer la captcha à la main. Voir le README pour l’installation.',
      modelsHintWin: 'Windows : installez le gestionnaire avec native/install.ps1 depuis le dossier du projet.',
      modelsHintUnix: 'macOS et Linux : installez le gestionnaire avec bash native/install.sh depuis le dossier du projet.',
      modelsHintAndroid: 'La résolution automatique n’est pas disponible sur Android : vous pouvez passer la captcha à la main.',
      trustLegend: 'Classement des sites',
      trustHint: 'Les sites du dépôt reçoivent un classement et sont triés : d’abord « sur la liste communautaire », puis non vérifiés, puis contestés et maliciels. La mention « sur la liste communautaire » ne garantit pas la sécurité. Ajoutez vos propres domaines : ils priment sur la liste commune.',
      trusted: 'Marquer comme « dans votre liste »',
      disputed: 'Contestés',
      malware: 'Maliciels',
      saveTrust: 'Enregistrer la liste',
      rejected: 'Non enregistré, un domaine comme example.com est attendu :',
      rejectedStored: 'Ignorés, un domaine comme example.com est attendu :',
      hide: 'Masquer les sites contestés et les maliciels dans les résultats',
      exportLists: 'Exporter les listes',
      importLists: 'Importer les listes',
      imported: 'Listes importées',
      importFailed: 'Échec de l’import : un JSON avec le champ lists est attendu',
      contributionLegend: 'Contribution au snapshot communautaire',
      contributionHint: 'Le bouton « Partager les plaintes avec la communauté » copie les plaintes trouvées dans le presse-papiers et ouvre une issue. Le compteur compte les clics et n’est enregistré que chez vous.',
      contributionCount: (n) => `Clics sur « Partager » : ${n}`,
      historyLegend: 'Historique des vérifications',
      historyHint: 'Enregistré localement, dans ce navigateur uniquement : quelles requêtes ont été vérifiées, combien de plaintes chargées et combien de domaines trouvés. Les 100 dernières entrées sur 90 jours.',
      historyExport: 'Exporter l’historique',
      historyClear: 'Effacer l’historique',
      historyEmpty: 'Rien pour l’instant',
    },
    pt: {
      lang: 'Idioma da interface',
      auto: 'Auto',
      hint: 'Opcional. Com um token de pesquisador do Lumen, a extensão consulta as reclamações diretamente (60 por minuto, sem limite por hora) e mostra as URLs completas.',
      label: 'Token do Lumen',
      save: 'Salvar',
      saved: 'Salvo',
      link: 'Obter um token em lumendatabase.org',
      autoCaptcha: 'Resolver a reCAPTCHA do Lumen automaticamente com modelos locais',
      extensionNote: 'Instale uma vez o manipulador local com o comando do README. ID desta extensão:',
      testModels: 'Verificar os modelos',
      modelsLoading: 'Carregando modelos…',
      modelsOk: 'Os dois modelos estão prontos',
      modelsFailed: 'Não foi possível verificar os modelos:',
      modelsNotInstalled: 'A resolução automática de captchas não está instalada. Isso é opcional: dá para passar a captcha à mão. Veja o README para instalar.',
      modelsHintWin: 'Windows: instale o manipulador com native/install.ps1 na pasta do projeto.',
      modelsHintUnix: 'macOS e Linux: instale o manipulador com bash native/install.sh na pasta do projeto.',
      modelsHintAndroid: 'A resolução automática não está disponível no Android: dá para passar a captcha à mão.',
      trustLegend: 'Classificação dos sites',
      trustHint: 'Sites do repositório recebem uma classificação e são ordenados: primeiro «na lista da comunidade», depois não verificados, depois em disputa e malware. A marca «na lista da comunidade» não garante segurança. Adicione seus próprios domínios: eles têm prioridade sobre a lista compartilhada.',
      trusted: 'Marcar como «na sua lista»',
      disputed: 'Em disputa',
      malware: 'Malware',
      saveTrust: 'Salvar lista',
      rejected: 'Não salvo, espera-se um domínio como example.com:',
      rejectedStored: 'Ignorados, espera-se um domínio como example.com:',
      hide: 'Ocultar sites em disputa e malware nos resultados',
      exportLists: 'Exportar listas',
      importLists: 'Importar listas',
      imported: 'Listas importadas',
      importFailed: 'Falha na importação: espera-se um JSON com o campo lists',
      contributionLegend: 'Contribuição para o snapshot compartilhado',
      contributionHint: 'O botão «Compartilhar reclamações com a comunidade» copia as reclamações encontradas para a área de transferência e abre uma issue. O contador conta os cliques e fica salvo apenas no seu navegador.',
      contributionCount: (n) => `Cliques em «Compartilhar»: ${n}`,
      historyLegend: 'Histórico de verificações',
      historyHint: 'Salvo localmente, apenas neste navegador: quais consultas foram verificadas, quantas reclamações carregaram e quantos domínios foram encontrados. As últimas 100 entradas dos últimos 90 dias.',
      historyExport: 'Exportar histórico',
      historyClear: 'Limpar histórico',
      historyEmpty: 'Nada por enquanto',
    },
  };

  const $ = (id) => document.getElementById(id);
  let osKind = 'unknown';
  const detectOs = (info) => {
    const ua = navigator.userAgent || '';
    if ((info && info.os === 'android') || ua.includes('Android')) return 'android';
    if ((info && info.os === 'win') || ua.includes('Windows')) return 'win';
    if (info && ['mac', 'linux', 'openbsd', 'cros'].includes(info.os)) return 'unix';
    if (['Mac', 'Linux', 'X11'].some((s) => ua.includes(s))) return 'unix';
    return 'unknown';
  };
  const platform = api.runtime.getPlatformInfo ? api.runtime.getPlatformInfo() : Promise.resolve(null);
  platform.then((info) => {
    osKind = detectOs(info);
    if (osKind === 'android') document.body.classList.add('android');
  }).catch(() => {
    osKind = detectOs(null);
    if (osKind === 'android') document.body.classList.add('android');
  });
  // The install hint only makes sense once the platform is known; without it the raw error stays as is.
  const modelsHint = (t) => {
    if (osKind === 'android') return t.modelsHintAndroid;
    if (osKind === 'win') return t.modelsHintWin;
    if (osKind === 'unix') return t.modelsHintUnix;
    return '';
  };
  let lang = 'en';
  let lastChoice;
  let sharedCount = 0;
  let historyEntries = [];

  function applyLang(choice) {
    lastChoice = choice;
    const chosen = Object.keys(I18N).includes(choice);
    const browserLang = (navigator.language || '').toLowerCase();
    lang = chosen ? choice : Object.keys(I18N).find((code) => browserLang.startsWith(code)) || 'en';
    const t = I18N[lang];
    document.documentElement.lang = lang;
    $('lang').value = chosen ? choice : 'auto';
    $('lang-auto').textContent = t.auto;
    $('lang-label').textContent = t.lang;
    $('hint').textContent = t.hint;
    $('label').textContent = t.label;
    $('save').textContent = t.save;
    $('link').textContent = t.link;
    $('auto-captcha-label').textContent = t.autoCaptcha;
    $('extension-note').textContent = t.extensionNote;
    $('test-models').textContent = t.testModels;
    $('trust-legend').textContent = t.trustLegend;
    $('trust-hint').textContent = t.trustHint;
    $('trusted-label').textContent = t.trusted;
    $('disputed-label').textContent = t.disputed;
    $('malware-label').textContent = t.malware;
    $('save-trust').textContent = t.saveTrust;
    $('hide-unsafe-label').textContent = t.hide;
    $('export-lists').textContent = t.exportLists;
    $('import-lists').textContent = t.importLists;
    $('contribution-legend').textContent = t.contributionLegend;
    $('contribution-hint').textContent = t.contributionHint;
    $('contribution-count').textContent = t.contributionCount(sharedCount);
    $('history-legend').textContent = t.historyLegend;
    $('history-hint').textContent = t.historyHint;
    $('export-history').textContent = t.historyExport;
    $('clear-history').textContent = t.historyClear;
    $('history-status').textContent = historyEntries.length ? String(historyEntries.length) : t.historyEmpty;
    // The extension ID follows the note in a code block.
    if (!$('extension-id')) {
      const code = document.createElement('code');
      code.id = 'extension-id';
      $('extension-note').appendChild(document.createTextNode(' '));
      $('extension-note').appendChild(code);
    }
    $('extension-id').textContent = api.runtime.id;
  }

  const langReady = api.storage.local.get(['lang', 'autoCaptcha', 'captchaStatus']).then((o) => {
    applyLang(o.lang);
    $('auto-captcha').checked = o.autoCaptcha !== false;
    $('model-status').textContent = o.captchaStatus || '';
  });

  $('lang').addEventListener('change', () => {
    const next = $('lang').value;
    api.storage.local.set({ lang: next }).then(() => applyLang(next));
  });

  $('auto-captcha').addEventListener('change', () => api.storage.local.set({ autoCaptcha: $('auto-captcha').checked }));

  $('test-models').addEventListener('click', async () => {
    const t = I18N[lang];
    $('model-status').textContent = t.modelsLoading;
    // getPlatformInfo resolves in a microtask, so by the first click the OS is known.
    await platform;
    const hint = modelsHint(t);
    try {
      const result = await api.runtime.sendMessage({ type: 'captchaTest' });
      if (result?.ok) {
        $('model-status').textContent = t.modelsOk;
      } else {
        let text = result?.notInstalled ? t.modelsNotInstalled : (result?.error || t.modelsFailed);
        if (hint) text += '\n' + hint;
        $('model-status').textContent = text;
      }
    } catch (error) {
      let text = t.modelsFailed + ' ' + error.message;
      if (hint) text += '\n' + hint;
      $('model-status').textContent = text;
    }
  });

  api.storage.local.get('lumenToken').then((o) => {
    $('token').value = o.lumenToken || '';
  });

  $('save').addEventListener('click', async () => {
    // A new token gets a fresh chance even if the previous one was rejected.
    await api.storage.local.set({ lumenToken: $('token').value.trim(), tokenRejected: false });
    $('status').textContent = I18N[lang].saved;
  });

  const TRUST_FIELDS = { trusted: 'userTrusted', disputed: 'userDisputed', malware: 'userMalware' };

  // Rejected entries stay in the field so they can be fixed instead of silently vanishing.
  function showTrustLists(lists, message) {
    const rejected = [];
    for (const id of Object.keys(TRUST_FIELDS)) {
      $(id).value = [...lists[id].domains, ...lists[id].rejected].join('\n');
      rejected.push(...lists[id].rejected);
    }
    $('trust-status').textContent = message(rejected);
  }

  langReady.then(() => api.storage.local.get([...Object.values(TRUST_FIELDS), 'hideUnsafe'])).then((o) => {
    const lists = {};
    // Older versions stored whatever was typed, so the stored values are parsed again.
    for (const [id, key] of Object.entries(TRUST_FIELDS)) lists[id] = parseDomainList(Array.isArray(o[key]) ? o[key] : []);
    showTrustLists(lists, (rejected) => (rejected.length ? I18N[lang].rejectedStored + ' ' + rejected.join(', ') : ''));
    $('hide-unsafe').checked = o.hideUnsafe === true;
  });

  $('save-trust').addEventListener('click', async () => {
    const lists = {};
    const stored = {};
    for (const [id, key] of Object.entries(TRUST_FIELDS)) {
      lists[id] = parseDomainList($(id).value);
      stored[key] = lists[id].domains;
    }
    await api.storage.local.set(stored);
    showTrustLists(lists, (rejected) => I18N[lang].saved + (rejected.length ? '. ' + I18N[lang].rejected + ' ' + rejected.join(', ') : ''));
  });

  $('hide-unsafe').addEventListener('change', () => {
    api.storage.local.set({ hideUnsafe: $('hide-unsafe').checked });
  });

  const download = (name, text) => {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  $('export-lists').addEventListener('click', async () => {
    const o = await api.storage.local.get(Object.values(TRUST_FIELDS));
    const payload = { source: 'google-unlocked', exported: new Date().toISOString(), lists: {} };
    for (const [id, key] of Object.entries(TRUST_FIELDS)) payload.lists[key] = Array.isArray(o[key]) ? o[key] : [];
    download('google-unlocked-lists.json', JSON.stringify(payload, null, 2));
  });

  $('import-lists').addEventListener('click', () => $('import-file').click());

  $('import-file').addEventListener('change', async () => {
    const file = $('import-file').files && $('import-file').files[0];
    $('import-file').value = '';
    if (!file) return;
    const t = I18N[lang];
    try {
      const data = JSON.parse(await file.text());
      const lists = data && data.lists ? data.lists : data;
      const parsedLists = {};
      const stored = {};
      for (const [id, key] of Object.entries(TRUST_FIELDS)) {
        parsedLists[id] = parseDomainList(Array.isArray(lists[key]) ? lists[key] : []);
        stored[key] = parsedLists[id].domains;
      }
      await api.storage.local.set(stored);
      showTrustLists(parsedLists, t.imported);
    } catch (e) {
      $('trust-status').textContent = t.importFailed;
    }
  });

  api.storage.local.get([HISTORY_KEY, SHARED_KEY]).then((o) => {
    sharedCount = (o[SHARED_KEY] && Number(o[SHARED_KEY].count)) || 0;
    historyEntries = Array.isArray(o[HISTORY_KEY]) ? o[HISTORY_KEY] : [];
    applyLang(lastChoice);
  }).catch(() => {});

  $('export-history').addEventListener('click', () => {
    download('google-unlocked-history.json', JSON.stringify({ source: 'google-unlocked', exported: new Date().toISOString(), history: historyEntries }, null, 2));
  });

  $('clear-history').addEventListener('click', async () => {
    historyEntries = [];
    await api.storage.local.set({ [HISTORY_KEY]: [] });
    applyLang(lastChoice);
  });
})();
