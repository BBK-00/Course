// Each row contains a concept, prompt, correct answer, two distractors and a reading source.
// Answer order is shuffled once per attempt and persisted with its draft.
const library={
 h:'web.dev/learn/html/',c:'web.dev/learn/css/',j:'javascript.info/',r:'react.dev/learn/',g:'git-scm.com/docs/',p:'cs50.harvard.edu/python/weeks/',s:'www.postgresql.org/docs/current/tutorial-',d:'docs.djangoproject.com/en/5.2/intro/tutorial',t:'www.django-rest-framework.org/api-guide/',a:'developer.android.com/develop/ui/compose/',k:'kotlinlang.org/docs/',w:'www.w3.org/WAI/tutorials/',v:'www.gov.uk/service-manual/user-research/',n:'pandas.pydata.org/docs/reference/api/',b:'learn.microsoft.com/en-us/power-bi/',m:'developers.google.com/machine-learning/crash-course/',q:'playwright.dev/docs/',o:'docs.docker.com/',x:'docs.github.com/en/actions/',y:'cs50.harvard.edu/cybersecurity/notes/',i:'docs.godotengine.org/en/stable/',z:'www.atlassian.com/agile/'
}
const examBank={
F:[
`HTML құрылымы|Беттің қай бөлігі негізгі мазмұнды білдіреді?|<main>|<aside>|<nav>|h:semantic-html
Сілтемелер|<a> тегінде сілтеменің мекенжайын қай атрибут белгілейді?|href|src|alt|h:links
Сурет сипаттамасы|Мағыналы суреттің мәтіндік баламасы қайда жазылады?|alt|width|href|h:images
Форма өрістері|label элементінің for мәні қай атрибутқа сәйкес болуы керек?|Өрістің id мәніне|Форманың action мәніне|Өрістің placeholder мәніне|h:forms
Тізімдер|Қадамдар ретін нөмірлеп көрсету үшін қай элемент қолданылады?|<ol>|<ul>|<dl>|h:lists`,
`Селекторлар|class="card" элементін қай селектор таңдайды?|.card|#card|card|c:selectors
Блок өлшемі|content-box ені 200 px, екі жағындағы padding 10 px, жиек жоқ. Жалпы ені қандай?|220 px|200 px|210 px|c:box-model
Flexbox|Flex контейнерінде негізгі ось бойымен туралайтын қасиет қайсы?|justify-content|align-items|text-align|c:flexbox
Grid|Екі тең баған құратын grid-template-columns мәнін таңда.|1fr 1fr|1fr|2fr 1fr|c:grid
Бейімделетін бет|Экран еніне қарай стильді шартты түрде қолдану үшін не қажет?|@media|@import|@keyframes|https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using`,
`Айнымалылар|Блок ішінде жарияланған санға кейін жаңа мән беру қажет. Қайсысын таңдайсың?|let|const|return|j:variables
Шартты өрнек|3 > 5 ? "А" : "Б" өрнегінің мәні қандай?|Б|А|false|j:ifelse
Функциялар|function twice(n){ return n*2 } шақырылғанда twice(4) не қайтарады?|8|6|4|j:function-basics
Массивтер|[2, 5, 8].filter(x => x > 4) нәтижесі қандай?|[5, 8]|[2]|[2, 5, 8]|j:array-methods
Оқиғалар|Батырманы басуды өңдеу үшін addEventListener әдісіне қай оқиғаны бересің?|click|load|scroll|j:introduction-browser-events`,
`Git индексі|Өзгерген файлды келесі коммитке қай команда дайындайды?|git add|git log|git status|g:git-add
Өзгерісті тіркеу|Дайындалған өзгерістерді жергілікті тарихқа қай команда жазады?|git commit|git fetch|git diff|g:git-commit
Нұсқаларды біріктіру|Басқа тармақтың өзгерістерін ағымдағы тармаққа біріктіру үшін қай команда қолданылады?|git merge|git status|git show|g:git-merge`,
`JSON|Қай жазба JSON нысанына жатады?|{"age":20}|{age:20}|{'age':20}|j:json
Желі сұрауы|fetch нәтижесіндегі HTTP 404 қатесін қалай анықтайсың?|response.status мәнін тексеремін|Тек catch блогын күтемін|response.length мәнін оқимын|j:fetch
Асинхронды жұмыс|async функциясында Promise нәтижесін күту үшін не жазылады?|await|yield|break|j:async-await`,
`Компоненттер|React компонентінің JSX атауы қалай басталады?|Бас әріптен|Міндетті түрде саннан|# таңбасынан|r:your-first-component
Параметрлер|Ата-ана компоненттен ішкі компонентке дерек қалай беріледі?|props арқылы|key мәнін ғана оқып|Компонент атауын өзгертіп|r:passing-props-to-a-component
Күйді басқару|Санауыш өзгергенде компонент қайта көрсетілуі үшін қай құрал қолайлы?|useState|Кәдімгі жергілікті айнымалы|console.log|r:state-a-components-memory
Тізімді көрсету|Тізім реті өзгерсе де элементті тануға қай key сенімді?|Элементтің тұрақты ID нөмірі|Әр көрсетілгенде жаңа кездейсоқ сан|Ағымдағы позициясы|r:rendering-lists`,
`Пернетақтамен тексеру|Тінтуірсіз батырмалар арасында ауысуды қай пернемен тексересің?|Tab|Esc|F5|https://www.w3.org/WAI/test-evaluate/easy-checks/
Сайтты жариялау|GitHub Pages үшін негізгі статикалық беттің қалыпты атауы қандай?|index.html|package.json|main.css|pages`],
B:[
`Функция және нәтиже|def f(x): return x + 2 болса, f(5) нешеге тең?|7|52|5|p:0/
Циклдер|list(range(3)) нәтижесі қандай?|[0, 1, 2]|[1, 2, 3]|[0, 1, 2, 3]|p:2/
Қателерді өңдеу|Python-да int("abc") шақырғанда қандай қате туады?|ValueError|KeyError|IndexError|p:3/`,
`Кестелерді біріктіру|Сол кестенің сәйкестігі жоқ жолдарын да қалдыратын біріктіру қайсы?|LEFT JOIN|INNER JOIN|CROSS JOIN ғана|s:join.html
Бірегейлік|Бөлме мен уақыт жұбы қайталанбауы үшін қандай шектеу қажет?|UNIQUE(room, time)|UNIQUE(room)|NOT NULL|https://www.postgresql.org/docs/current/ddl-constraints.html
Транзакция|Бір операция сәтсіз аяқталса, әлі бекітілмеген өзгерістерді қалай қайтарасың?|ROLLBACK|COMMIT|SELECT|s:transactions.html`,
`URL бағыттау|Django-да мекенжайды көрініспен байланыстыратын тізім қайсы?|urlpatterns|INSTALLED_APPS|MIDDLEWARE|d:01/
Миграция|Дайын миграцияны дерекқорға қолданатын команда қайсы?|manage.py migrate|manage.py makemigrations|manage.py runserver|d:02/
Шаблон|Django шаблонында title мәнін қалай шығарасың?|{{ title }}|{% title %}|{# title #}|d:03/`,
`Сериализация|DRF ішінде кіріс деректерін тексеру үшін қай әдіс шақырылады?|is_valid()|is_secure()|render()|t:serializers/
Қолжетімділік|DRF жүйесінде тек тіркеліп кіргендерге рұқсат беретін класс қайсы?|IsAuthenticated|AllowAny|ReadOnlyModelViewSet|t:permissions/
HTTP жауабы|Жаңа ресурс сәтті жасалғанын қай код білдіреді?|201|400|404|t:status-codes/`,
`Автоматты тексеру|Екі мәннің теңдігін тексеретін unittest әдісі қайсы?|assertEqual|assertIsNone|assertRaises|dt
Тест клиенті|Django тест клиентінде бетті оқу сұрауы қалай жіберіледі?|client.get("/")|client.save("/")|client.delete("/")|https://docs.djangoproject.com/en/5.2/topics/testing/tools/`,
`Контейнер порты|8080:8000 сәйкестігінде компьютерден қай портқа қосыласың?|8080|8000|80|o:engine/network/port-publishing/
Қызметтер байланысы|Compose ішіндегі қосымша db сервисіне ортақ желіде қай атаумен қатынайды?|db|localhost|127.0.0.1|o:compose/how-tos/networking/`],
M:[
`Kotlin айнымалылары|Мәні қайта тағайындалмайтын айнымалы қалай жарияланады?|val|var|fun|k:basic-syntax.html
Бос мән|Қай Kotlin типі null мәнін қабылдайды?|String?|String|Int|k:null-safety.html`,
`Compose күйі|Қайта құрастыру арасында мәнді есте сақтайтын функция қайсы?|remember|println|repeat|a:state
Батырма әрекеті|Compose Button басылғанда қай параметрдегі әрекет орындалады?|onClick|modifier|enabled|a:components/button`,
`Жылжымалы тізім|Көп жолды тік тізімнің көрінетін бөлігін ғана құратын компонент қайсы?|LazyColumn|Row|Box|a:lists
Тақырып пен түс|Material 3 ішінде қолданбаның түс жүйесі қайда беріледі?|MaterialTheme.colorScheme|NavHost|LazyRow|a:designsystems/material3`,
`Навигация|Compose-та экрандар арасында өтуді қай нысан басқарады?|NavController|TextStyle|ColorScheme|a:navigation
Күйді қалпына келтіру|Экран бұрылған соң қарапайым мәтінді қалпына келтіруге қайсысы жарайды?|rememberSaveable|Кәдімгі val|Тек remember|a:state-saving`,
`Желілік рұқсат|Android қолданбасына интернет қажет. Manifest ішінде қандай рұқсат беріледі?|android.permission.INTERNET|android.permission.CAMERA|android.permission.VIBRATE|https://developer.android.com/develop/connectivity/network-ops/connecting
Желімен жұмыс|Жауап кешіккенде интерфейсті қатырып алмау үшін қай тәсіл қолайлы?|Асинхронды сұрау|Негізгі ағынды бұғаттау|Әр кадрда жаңа сұрау жіберу|and5`,
`Room кестелері|Кестені сипаттайтын класқа қандай белгі қойылады?|@Entity|@Dao|@Query|https://developer.android.com/training/data-storage/room/defining-data
Дерекке қатынау|Room ішінде сұрау әдістері қайда жазылады?|DAO|AndroidManifest|Түс тақырыбы|https://developer.android.com/training/data-storage/room/accessing-data`],
U:[
`Зерттеуді жоспарлау|Тіркелу неге аяқталмайтынын зерттеу үшін кімді шақырған жөн?|Тіркеліп көрген, соның ішінде оны аяқтамаған адамдарды|Тек жобаның авторларын|Тек қызмет иелерін|research
Сұхбат|Қай сұрақ жауапқа бағыт бермейді?|Соңғы рет қалай тіркелдіңіз?|Біздің форма ыңғайлы ғой, солай ма?|Жаңа батырма жақсырақ па?|v:using-in-depth-interviews`,
`Алғашқы сызба|Қағаз сызбада бірінші кезекте нені тексересің?|Ақпараттың орналасуы мен қадам ретін|Сервердің жүктемесін|Сурет файлының сапасын|proto
Бет құрылымы|Оқырманға бөлімдердің өзара байланысын көрсету үшін не қажет?|Реті сақталған тақырыптар|Барлық сөзді бас әріппен жазу|Бірдей көрінетін бос блоктар|w:page-structure/headings/`,
`Көрнекі басымдық|Басты әрекет бірден байқалуы үшін не істейсің?|Бір негізгі батырманы айқындаймын|Барлық сілтемені бірдей ерекшелеймін|Барлық мәтінді үлкейтемін|design
Қате туралы хабарлама|Түсті ажыратуы қиын адам қатені қалай байқайды?|Өріс жанындағы нақты мәтіннен|Тек қызыл жиектен|Тек реңк айырмасынан|w:forms/notifications/`,
`Өту сценарийі|Интерактивті үлгіде қате енгізуді тексеру үшін қандай жол қажет?|Қате күйі және түзетіп қайта жіберу|Тек сәтті аяқталу беті|Логотиптің үш нұсқасы|ux
Қадамдарға бөлу|Ұзақ өтінімде адамның қай тұста екенін не көрсетеді?|Ағымдағы қадам мен жалпы қадам саны|Бірдей түсті фон|Тек соңғы батырма|w:forms/multi-page/`,
`Өрістерді атау|Экраннан оқитын бағдарламаға енгізу өрісінің мақсатын не түсіндіреді?|Өріспен байланысқан label|Тек фон түсі|Тек сызық ұзындығы|w:forms/labels/
Сурет баламасы|Тек безендіруге арналған суреттің балама мәтіні қандай болуы керек?|Бос alt=""|Файлдың толық жолы|Суреттің өлшемі|w:images/decorative/`,
`Тапсырма беру|Пайдаланушының іздеу жолын бақылау үшін қандай нұсқау дұрыс?|Ертеңгі пойыздың уақытын табыңыз|Іздеу белгісін басыңыз|Жоғарғы мәзірді ашыңыз|usability
Нәтижені талдау|Тікелей бақылауға қай жазба жатады?|Үш адам артқа екі рет оралды|Бәріне бұл түс ұнамайды|Мәзірді ешкім түсінбейді|v:analyse-a-research-session`],
D:[
`SQL сүзгісі|Топтастыру алдында жолдарды қай оператор іріктейді?|WHERE|HAVING|ORDER BY|s:select.html
Топтық есеп|Әр қала бойынша жол санын бөлек есептеу үшін не қосасың?|GROUP BY city|ORDER BY city|LIMIT 1|s:agg.html`,
`Тізім индекстері|a = [10, 20, 30] болса, a[1] не береді?|20|10|30|p:2/
Файл оқу|Python-да бар файлды өзгертпей, тек оқу үшін қай режим қажет?|r|w|a|p:6/`,
`Кестені жүктеу|CSV файлын DataFrame ретінде ашатын функция қайсы?|pd.read_csv|pd.concat|pd.Series|n:pandas.read_csv.html
Топтау|Әр топтың орташа ұпайын қалай табасың?|df.groupby('team')['score'].mean()|df['score'].sum()|df.head()|n:pandas.DataFrame.groupby.html`,
`Бос мәндер|Pandas-та бос мәндерді анықтайтын әдіс қайсы?|isna()|describe()|sort_values()|n:pandas.DataFrame.isna.html
Қайталанатын жолдар|Толық қайталанған жолдың біреуін ғана қалдыратын әдіс қайсы?|drop_duplicates()|dropna()|reset_index()|n:pandas.DataFrame.drop_duplicates.html`,
`Деректерді дайындау|Power BI ішінде импорт алдында баған түрін қай құралмен өзгертесің?|Power Query|Карта диаграммасы|Бет фоны|b:transform-model/desktop-query-overview
Кестелер байланысы|Customers кестесінде ID бірегей, Orders кестесінде қайталанады. Қандай байланыс қажет?|Бірден көпке|Бірден бірге|Байланыс қажет емес|b:transform-model/desktop-relationships-understand`,
`Диаграмма таңдау|Айлар бойынша көрсеткіштің өзгерісін қай график анық береді?|Сызықтық график|Бір сандық карточка|Географиялық карта|b:visuals/power-bi-line-chart
Есепті сүзу|Көрермен есеп бетінен ай таңдау үшін қандай элемент қолайлы?|Slicer|Тақырып|Сурет|b:visuals/power-bi-visualization-slicers`],
A:[
`Python тізімі|[x*2 for x in [1,3]] өрнегінің мәні қандай?|[2, 6]|[1, 3, 1, 3]|[3, 5]|https://docs.python.org/3/tutorial/datastructures.html
Функциялар|def scale(x, k=2): return x*k болса, scale(3) нәтижесі қандай?|6|3|5|https://docs.python.org/3/tutorial/controlflow.html`,
`Арифметикалық орта|2, 4, 9 мәндерінің арифметикалық ортасы нешеге тең?|5|4|7|prep
Кесте өлшемі|100 жолы және 4 бағаны бар DataFrame үшін shape қандай?|(100, 4)|(4, 100)|(400,)|n:pandas.DataFrame.shape.html`,
`Оқу және тексеру жиыны|Ертеңгі сұранысты болжауды қалай тексерген дұрыс?|Ертеректегі күндерде оқытып, кейінгі күндерде тексеру|Барлық күнді әрі оқытуға, әрі тексеруге алу|Жауапты кіріс белгісіне қосу|https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html
Деректердің араласуы|Бос мәндерді толтыратын орташа шаманы қайдан есептейсің?|Тек оқу жиынынан|Тест жауабынан|Бүкіл жиынды бөлмей тұрып|https://scikit-learn.org/stable/common_pitfalls.html`,
`Сызықтық модель|y = 3x + 2 болса, x = 4 үшін болжам қандай?|14|12|18|m:linear-regression
Қате функциясы|Нақты мән 7, болжам 4. Қатенің квадраты қанша?|9|3|11|m:linear-regression/loss`,
`Орташа абсолюттік қате|Абсолюттік қателер 1, 2, 6. MAE нешеге тең?|3|9|2|https://scikit-learn.org/stable/modules/generated/sklearn.metrics.mean_absolute_error.html
Шамадан тыс бейімделу|Оқу қатесі кеміп, тексеру қатесі ұдайы өсуде. Ықтимал себеп қандай?|Модель оқу мысалдарына артық бейімделді|Екі жиын бірдей жақсарды|Болжам қатесіз болды|m:overfitting/overfitting`,
`Модельді салыстыру|Екі модельдің сапасын салыстыру үшін нені бірдей ұстайсың?|Тексеру деректері мен өлшемді|Әр модельге бөлек есептеу өлшемін|Тек модель атын|https://scikit-learn.org/stable/modules/model_evaluation.html
Тәжірибені қайталау|Бөлуді қайталау үшін train_test_split ішінде нені бекітесің?|random_state|Тек баған аттарын|Файлдың түсін|https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.train_test_split.html`],
Q:[
`Күтілетін нәтиже|Себетте 2 кітап бар. Біреуін алып тастау сынағының күтілетін нәтижесі қайсы?|Себетте 1 кітап қалды|Өшіруді басу|Себетті ашу|qa
Ақауды сипаттау|Қатені басқа адам дәл қайталауы үшін не қажет?|Орта, нақты қадамдар, күтілген және нақты нәтиже|Тек қате шыққан күн|Тек бет атауы|https://www.browserstack.com/guide/how-to-write-a-bug-report`,
`Шекаралық мәндер|1–10 аралығындағы бүтін сандар қабылданады. Екі шекті қандай жиын тексереді?|0, 1, 10, 11|2, 3, 4, 5|1, 4, 7, 10|https://istqb.org/wp-content/uploads/2025/10/Boundary-Value-Analysis-white-paper.pdf
Форманы тексеру|Міндетті өрісті тексеретін теріс сынақ қайсы?|Өрісті бос қалдырып жіберу|Дұрыс мән енгізу|Фонды өзгерту|w:forms/validation/`,
`HTTP әдістері|Ақпаратты оқуға арналған әдіс қайсы?|GET|POST|DELETE|https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/GET
Жауап кодтары|Жоқ ресурс сұралса, қандай код күтіледі?|404|200|201|https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/404`,
`Салыстыру|JavaScript тілінде 5 === "5" нәтижесі қандай?|false|true|undefined|j:comparison
Асинхронды тексеріс|Promise аяқталғанша async тест ішінде нені қолданасың?|await|typeof|continue|j:async-await`,
`Элементті табу|Playwright ішінде батырманы рөлі және атауы арқылы табатын әдіс қайсы?|getByRole|getByAltText|getByPlaceholder|q:locators
Нәтижені растау|Элементтің көрінгенін қандай тексеріс растайды?|await expect(item).toBeVisible()|await item.click()|await page.reload()|q:test-assertions`,
`Тесттерді іске қосу|Playwright тесттер жинағын қалай іске қосасың?|npx playwright test|npm init|git status|q:running-tests
Ақауды талдау|Сәтсіз сынақтың қадамдары мен экран күйін қай құралдан қарайсың?|Trace Viewer|Codegen ғана|Package Manager|q:trace-viewer`],
O:[
`Каталогтар|Терминалда ағымдағы каталогтың толық жолын қай команда көрсетеді?|pwd|cd|mkdir|https://swcarpentry.github.io/shell-novice/02-filedir.html
Мәтіннен іздеу|Файлдағы ERROR сөзі бар жолдарды қай команда іріктейді?|grep ERROR app.log|wc -l app.log|head app.log|https://swcarpentry.github.io/shell-novice/07-find.html`,
`Git тармақтары|Жаңа feature тармағын құрып, оған бірден қалай өтесің?|git switch -c feature|git log feature|git add feature|g:git-switch
Өзгерістер тарихы|Коммиттер тізімін не көрсетеді?|git log|git init|git add|g:git-log`,
`Контейнер бейнесі|Dockerfile ішінде базалық бейне қандай нұсқаумен беріледі?|FROM|COPY|EXPOSE|o:reference/dockerfile/
Контейнерді іске қосу|Бейнеден жаңа контейнерді қай команда іске қосады?|docker run|docker images|docker inspect|o:reference/cli/docker/container/run/`,
`Compose конфигурациясы|Compose файлында қолданба мен базаны қай бөлімде сипаттайсың?|services|volumes|secrets|o:reference/compose-file/services/
Қызметтерді іске қосу|Compose қызметтерін фондық режимде қалай іске қосасың?|docker compose up -d|docker compose config|docker compose logs|o:reference/cli/docker/compose/up/`,
`GitHub Actions|Жұмыс ағынының YAML файлы қай каталогта орналасады?|.github/workflows|.git/hooks|src/tests|action
Оқиғалар|Репозиторийге коммиттер жіберілгенде тексерісті бастайтын оқиға қайсы?|push|schedule|workflow_dispatch|x:reference/workflows-and-actions/events-that-trigger-workflows`,
`Тұрақты сақтау|Контейнер жойылса да деректі сақтауға не қолайлы?|Атаулы volume|Контейнердің уақытша қабаты|Процесс жады|o:engine/storage/volumes/
Диагностика|Compose қызметінің соңғы хабарламаларын қай команда көрсетеді?|docker compose logs|docker compose build|docker compose version|o:reference/cli/docker/compose/logs/`],
S:[
`Кіруді растау|Қай жұп екі бөлек факторға жатады?|Құпиясөз бен физикалық қауіпсіздік кілті|Екі құпиясөз|PIN және құпия сұрақтың жауабы|sec0
Рұқсаттарды бөлу|Есепті тек көруге тиіс қызметкерге қандай құқық жеткілікті?|Тек оқуға рұқсат|Әкімші құқығы|Барлық файлды өзгерту|https://csrc.nist.gov/glossary/term/least_privilege`,
`Деректерді қорғау|Құпия файлды кілтсіз оқылмайтын етуге не қолданылады?|Шифрлау|Атауын өзгерту|Басқа папкаға көшіру|sec1
Сақтық көшірме|Көшірменің жарамдылығын қалай тексересің?|Оқшау ортада қалпына келтіріп көремін|Атын ғана қараймын|Тек көлемін қараймын|https://www.cisa.gov/stopransomware/ransomware-guide`,
`Жаңартулар|Өндіруші шығарған қауіпсіздік түзетуінің мақсаты қандай?|Белгілі осалдықты жою|Дисплейді үлкейту|Файл атауын өзгерту|sec2
Қорғаныс тәртібі|Маңызды жаңартуды орнатқан соң нені тексеру керек?|Нұсқа мен қызметтің қалыпты жұмысын|Тек жүктелген файлдың атауын|Тек экран жарығын|https://www.cisa.gov/secure-our-world/update-software`,
`Қолданба рұқсаттары|Құжатты өзгерту құқығын міндетті түрде қайда тексеру керек?|Серверде әр сұрау кезінде|Тек батырманы жасырғанда|Тек бет ашылғанда|sec3
Сеансты аяқтау|Ортақ құрылғыда жұмысты аяқтағанда не істейсің?|Аккаунттан шығамын|Тек терезені кішірейтемін|Басқа қойынды ашамын|https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html`,
`Құпиялылық|Тек курсқа қатысушылар санын санау үшін не жеткілікті?|Жиынтық сан|Толық мекенжайлар|Құжат көшірмелері|sec4
Деректі азайту|Сауалнамада қандай мәліметті сұрау орынды?|Мақсатқа тікелей керек мәліметті|Кейін керек болуы мүмкін барлық мәліметті|Тіркелушінің барлық байланысын|https://www.w3.org/TR/privacy-principles/`],
G:[
`Godot түйіндері|Сахнаның негізгі құрылымдық бөлігі қалай аталады?|Node|Texture|Frame|i:getting_started/step_by_step/nodes_and_scenes.html
Сахнаны қайталап қолдану|Бірдей он нысан жасауға не ыңғайлы?|Бір сахнадан он дана жасау|Он жеке жоба ашу|Тек бір суретті үлкейту|i:getting_started/step_by_step/instancing.html`,
`GDScript айнымалылары|GDScript тілінде ұпай айнымалысын қалай жариялайсың?|var score = 0|let score = 0|int score := 0|i:getting_started/step_by_step/scripting_first_script.html
Сигналдар|Ұпай өзгергенін интерфейске тікелей тәуелділіксіз қалай хабарлайсың?|Сигнал жіберу|Жобаны қайта ашу|Сахнаны жою|i:getting_started/step_by_step/signals.html`,
`Қозғалыс жылдамдығы|Жылдамдық 120 px/с, уақыт 0,5 с. Орын қаншаға өзгереді?|60 px|120 px|240 px|player
Енгізуді өңдеу|Басылып тұрған әрекетті анықтау үшін қай әдіс қажет?|Input.is_action_pressed|get_node|queue_free|i:getting_started/step_by_step/scripting_player_input.html`,
`Ойын нысандары|Кедергіні басқа сахналарда қайта пайдалану үшін қалай ұйымдастырасың?|Жеке сахна ретінде|Тек мәзір мәтіні ретінде|Жоба атауы ретінде|i:getting_started/first_2d_game/04.creating_the_enemy.html
Уақыт аралығы|Әр екі секунд сайын кедергі шығару үшін қай түйін ыңғайлы?|Timer|Label|Camera2D|i:classes/class_timer.html`,
`Ұпайды көрсету|Экранға ұпай мәтінін шығаруға қай түйін қолайлы?|Label|AudioStreamPlayer|Timer|i:classes/class_label.html
Бастау батырмасы|Button басылғанын қай сигнал көрсетеді?|pressed|timeout|body_entered|hud`,
`Экспорт үлгілері|Godot жобасын басқа платформаға жинауға не орнатылады?|Экспорт үлгілері|Тек жаңа қаріп|Тек сурет редакторы|export
Браузерге жариялау|Браузерде іске қосылатын жинаққа қай экспорт бағытын таңдайсың?|Web|Windows Desktop|Android|i:tutorials/export/exporting_for_web.html`],
P:[
`Мәселені анықтау|Сұхбатта нақты тәжірибені қай сұрақ ашады?|Соңғы рет орын брондағанда не болды?|Біз ұсынған батырма керемет пе?|Осындай қосымшаны міндетті түрде алар ма едіңіз?|v:using-in-depth-interviews
Қажеттілікті сипаттау|Қай тұжырым пайдаланушының қажетін көрсетеді?|Сабаққа дейін бос бөлмені табу керек|Үш көк батырма керек|Жаңа логотип салу керек|https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs`,
`Болжам құру|Қай тұжырымды тәжірибеде тексеруге болады?|Өрісті қысқартсақ, аяқтау үлесі 60%-дан 70%-ға өседі|Өнім бұрынғыдан керемет болады|Жұмыс жақсарады|pm
Нәтиже көрсеткіші|200 адам тіркелуді бастап, 140-ы аяқтады. Аяқтау үлесі қандай?|70%|60%|40%|product`,
`Басымдық белгілеу|Бір күнде көбірек адамға пайда келтіру үшін қай істі таңдайсың?|1 күнде 50 адамға|3 күнде 100 адамға|1 күнде 20 адамға|z:product-management/prioritization-framework
Ең шағын нұсқа|Брондау қажеттілігін тексеру үшін алғашқы нұсқаға не қажет?|Бос орынды тауып, брондау|Тек профиль безендіру|Тек түс таңдау|z:product-management/minimum-viable-product`,
`Прототип|Идеяның орындалу ретін код жазбай қалай көрсетесің?|Өзара байланысқан экран сызбасымен|Жылдық есеппен|Логотиппен|proto
Қолдану сынағы|Қатысушы тапсырма орындағанда не тіркейсің?|Қай қадамда кідіріп, не істегенін|Тек өзі ұнатқан түсті|Тек жасаушының пікірін|usability`,
`Kanban|Жартылай аяқталған істер көбейсе, нені шектеу орынды?|Қатар жүретін жұмыстар санын|Дайын істер тізімін|Клиент пікірін|z:kanban/wip-limits
Қабылдау шарты|Қай шарттың орындалуын нақты тексеруге болады?|Бронь расталғанда нөмір экранға шығады|Бәрі әдемі болсын|Қолданба ұнасын|z:project-management/user-stories`,
`Өнім жоспары|Даму жоспары команданы неге бағыттайды?|Мақсат пен басым нәтижелерге|Тек файл атауларына|Тек код жолдарының санына|map
Іске қосқаннан кейінгі бағалау|Жаңа мүмкіндік пайда әкелгенін қалай тексересің?|Негізгі көрсеткішті бастапқы мәнімен салыстыру|Тек жазылған кодты санау|Тек жиналыс санын есептеу|z:product-management/product-metrics`],
E:[
`CSV оқу|CSV өрістерін тақырып атауымен алатын Python құралы қайсы?|csv.DictReader|json.dumps|str.upper|https://docs.python.org/3/library/csv.html
Файл пішімі|Қазақ әріптері бар UTF-8 файлды қалай ашасың?|encoding="utf-8"|encoding="ascii"|encoding="latin-1"|p:6/`,
`Басты кілт|Жолды бірегей анықтайтын және бос бола алмайтын шектеу қайсы?|PRIMARY KEY|DEFAULT|ORDER BY|https://www.postgresql.org/docs/current/ddl-constraints.html
Сыртқы кілт|Тапсырыстың нақты клиентке тиесілі болуын не қамтамасыз етеді?|FOREIGN KEY|LIMIT|DISTINCT|s:fk.html`,
`Контейнердегі дерекқор|Қайта құру кезінде базаны сақтау үшін дерек каталогын қайда жалғайсың?|Volume ішіне|Уақытша жадқа|Журналға|o:engine/storage/volumes/
Орта айнымалылары|Compose сервисіне орта айнымалысын қай өріспен беруге болады?|environment|ports|image|o:compose/how-tos/environment-variables/set-environment-variables/`,
`Деректерді жүктеу|Бір файлды екі рет өңдегенде жолдар қайталанбауы үшін не қажет?|Тұрақты кілтпен бар жазбаны жаңарту|Әр жолға жаңа кездейсоқ кілт қосу|Кестеге соқыр түрде қайта қосу|https://www.postgresql.org/docs/current/sql-insert.html
Жаппай импорт|PostgreSQL кестесіне CSV дерегін жүктейтін SQL командасы қайсы?|COPY|EXPLAIN|GRANT|https://www.postgresql.org/docs/current/sql-copy.html`,
`Бос кілттер|SQL сұрауында бос мәнді қай шарт табады?|id IS NULL|id = NULL|id = 0|https://www.postgresql.org/docs/current/functions-comparison.html
Қайталанған жазбалар|GROUP BY id кейін қай шарт қайталанған кілттерді қалдырады?|HAVING COUNT(*) > 1|LIMIT 1|ORDER BY id|s:agg.html`,
`Есепті жоспарлау|Апта сайын адамның араласуынсыз есеп алуға не қажет?|Уақыт кестесі бойынша іске қосу|Тек қолмен ашу|Есептің атауын ауыстыру|eng
Жаңарту уақытын бақылау|Соңғы жүктелген уақытты қай өрнек көрсетеді?|MAX(loaded_at)|MIN(loaded_at)|COUNT(*)|https://www.postgresql.org/docs/current/functions-aggregate.html`]
}
function parseExam(row){
 const [name,prompt,correct,b,c,ref]=row.split('|')
 const [prefix,path]=ref.split(':')
 const url=ref.startsWith('https://')?ref:guides[ref]?.[2]||'https://'+library[prefix]+path
 return {name,prompt,answers:[correct,b,c],url}
}
const subjects=Object.fromEntries(Object.entries(examBank).map(([key,units])=>[key,units.map(block=>block.split('\n').map(parseExam))]))

