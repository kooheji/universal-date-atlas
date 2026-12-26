import './credits.css'

// Keep required original-language notices intact when the rest of the interface changes.
const publisherNotices = [
  ['Dragon Age', 'This website is not endorsed by or affiliated with EA or its licensors.'],
  ['The Witcher', 'This is an unofficial fan work and is not approved/endorsed by CD PROJEKT RED.'],
  ['Final Fantasy XIV', '© SQUARE ENIX'],
  ['Warcraft', 'World of Warcraft and Warcraft are trademarks or registered trademarks of Blizzard Entertainment, Inc., in the U.S. and/or other countries.'],
]

const copy = {
  en: {
    title: 'About & Credits',
    status: 'This is an unofficial fan project, independent of the publishers.',
    close: 'Close',
    footer: 'This independent atlas is unaffiliated with the owners of the fictional worlds, trademarks and images shown. They retain their rights. No endorsement is implied.',
    project: 'Universal Chronology Atlas',
    intro: 'Ahmed Alkooheji created this independent atlas to explore how different cultures, astronomers and storytellers describe the same day.',
    method: 'How dates are calculated',
    calculations: 'The Atlas compares civil dates using calendar rules, historical reference dates and astronomical calculations. Sky results depend on UTC time and, where relevant, your location.',
    limits: 'Historical dates may be reconstructions. The Bahrain Hijri model uses lunar conjunction and the Moon’s altitude at sunset in Makkah. Follow official announcements for religious observance.',
    sources: 'Calendar sources',
    book: 'Calendrical Calculations',
    calendarData: 'Unicode calendar data',
    council: 'Bahrain’s Supreme Council for Islamic Affairs',
    fiction: 'Fictional chronologies',
    mapping: 'The Atlas relates fictional timelines to Earth dates for comparison. An Atlas mapping is an interpretation, even when the story supplies a reference date. The illustrations identify fictional calendars and may differ from the emblems used in the stories.',
    rights: 'Artwork & acknowledgements',
    art: 'Ahmed Alkooheji used ChatGPT to generate reference images from text prompts and occasional sketches. He traced the original numbered illustrations by hand in Adobe Illustrator. The redesigned symbols are AI-assisted vector designs. Sunrise Eagle shows a single eagle against the rising sun. Moonrise Wolf shows a howling wolf beside a crescent. Each illustration appears on its calendar card and its shortcut. ChatGPT generated the link preview, including its lettering. The chrysanthemum illustrates the Japanese Imperial calendar and may differ from the official emblem. A rising sun above an open book represents the Indian National Calendar (Saka). Names and symbols identify the subjects being compared. Their inclusion implies no sponsorship or endorsement.',
    owners: 'Third-party rights remain with their owners. Please check permissions before reusing an illustration or mark.',
    notices: 'Fiction credits and notices',
    context: 'These credits identify relevant works and publishers. Rights can differ between books, films and games.',
    software: 'Software & licenses',
    thanks: 'The Atlas uses Astronomy Engine for sky calculations, Temporal and calendar libraries for dates, and Three.js for the moving illustrations. The licenses below cover the named components.',
    listing: 'Bundled software licenses',
    guide: 'Additional notices',
    tools: 'Build tools',
    contact: 'Corrections & rights enquiries',
    enquiries: 'For an attribution, correction or removal request, identify the item and its location in a project issue. Issues are public. Please leave out private information.',
    link: 'Contact the project on GitHub',
    secondary: 'Other references',
  },
  ar: {
    title: 'عن الأطلس والشكر والتقدير',
    status: 'هذا مشروع غير رسمي من إعداد المعجبين، مستقلّ عن الناشرين.',
    close: 'إغلاق',
    footer: 'هذا مشروع مرجعي مستقل لا يتبع أصحاب الحقوق في العوالم الخيالية والعلامات والصور المعروضة ولا يعني عرضها أنهم يؤيدونه. وتبقى حقوقهم محفوظة.',
    project: 'أطلس التسلسل الزمني العالمي',
    intro: 'أنشأ أحمد الكوهجي هذا الأطلس المستقل لاستكشاف كيف تصف الثقافات المختلفة وعلماء الفلك ورواة القصص اليوم نفسه.',
    method: 'كيف تُحسب التواريخ؟',
    calculations: 'يقارن الأطلس التواريخ المدنية بالاستناد إلى قواعد التقاويم ومراجع تاريخية وحسابات فلكية. تعتمد النتائج الفلكية على التوقيت العالمي المنسّق، ويتأثر بعضها بموقعك الجغرافي.',
    limits: 'بعض التواريخ القديمة تقديرية. ويعتمد حساب التقويم الهجري للبحرين على الاقتران وارتفاع القمر عند غروب الشمس في مكة المكرمة. ولتحديد المناسبات الدينية، يُرجى الرجوع إلى الإعلانات الرسمية.',
    sources: 'مراجع التقاويم',
    book: 'كتاب حسابات التقاويم',
    calendarData: 'بيانات التقاويم في معيار يونيكود',
    council: 'المجلس الأعلى للشؤون الإسلامية في البحرين',
    fiction: 'التسلسل الزمني في العوالم الخيالية',
    mapping: 'يربط الأطلس بين تواريخ العوالم الخيالية وتواريخ الأرض للمقارنة. وهذا الربط اجتهاد من الأطلس حتى حين يَرِد تاريخ مرجعي في القصة نفسها. يستخدم الأطلس رسوماً توضيحية للتعريف بالتقاويم الخيالية، وقد تختلف هذه الرسوم عن الشعارات الواردة في القصص.',
    rights: 'الرسوم وحقوق أصحابها',
    art: 'استخدم أحمد الكوهجي ChatGPT لتوليد صور مرجعية من أوصاف نصية، واستعان أحياناً برسوم أولية. ثم تتبّع تفاصيل الصور يدوياً في Adobe Illustrator لإعداد الرسوم الأصلية المرقّمة. وصُمّمت الرموز الجديدة بصيغة متجهية بمساعدة الذكاء الاصطناعي. يظهر في رسم «نسر الشروق» نسر واحد أمام الشمس المشرقة، وفي رسم «ذئب طلوع القمر» ذئب يعوي بجانب هلال. ويظهر كل رسم على بطاقة التقويم وفي اختصارها. وولّد ChatGPT صورة معاينة الرابط كاملةً، بما فيها النصوص. ترمز زهرة الأقحوان إلى التقويم الإمبراطوري الياباني، وقد يختلف رسمها عن الشعار الرسمي. ترمز شمس تشرق فوق كتاب مفتوح إلى التقويم الوطني الهندي (ساكا). وتَرِد الأسماء والرموز للتعريف بموضوعات المقارنة، ولا يعني عرضها أن أصحاب الحقوق يرعون المشروع أو يؤيدونه.',
    owners: 'تظل حقوق الغير محفوظة لأصحابها. يُرجى التحقق من أذونات الاستخدام قبل إعادة استعمال أي رسم أو علامة.',
    notices: 'حقوق الأعمال الخيالية وتنويهات الناشرين',
    context: 'تُعرّف هذه القائمة بالأعمال المعنية وناشريها. وقد تختلف الحقوق بين الكتب والأفلام والألعاب. تَرِد تنويهات الناشرين بلغتها الأصلية.',
    software: 'البرمجيات وتراخيصها',
    thanks: 'يستخدم الأطلس مكتبة Astronomy Engine للحسابات الفلكية، وTemporal ومكتبات التقاويم لحساب التواريخ، وThree.js للرسوم المتحركة. تخصّ التراخيص الآتية المكوّنات المذكورة فيها.',
    listing: 'تراخيص البرمجيات المضمّنة',
    guide: 'تنويهات إضافية',
    tools: 'أدوات البناء',
    contact: 'التصحيحات واستفسارات أصحاب الحقوق',
    enquiries: 'لطلب إضافة إشارة إلى صاحب الحق أو تصحيح محتوى أو إزالته، حدّد العنصر ومكانه في صفحة ملاحظات المشروع. تُنشر الملاحظات للعموم، لذا يُرجى تجنّب إدراج معلومات خاصة.',
    link: 'تواصل مع المشروع عبر GitHub',
    secondary: 'مراجع أخرى',
  },
}

const fictionCredits = [
  ['Star Trek', 'CBS Studios and Paramount Pictures'],
  ['Middle-earth', 'J.R.R. Tolkien, the Tolkien Estate and Middle-earth Enterprises'],
  ['The Elder Scrolls', 'Bethesda Game Studios and ZeniMax Media'],
  ['Warhammer and Warhammer 40,000', 'Games Workshop'],
  ['Star Wars', 'Lucasfilm'],
  ['Battlestar Galactica', 'Universal and SYFY'],
  ['A Song of Ice and Fire / Game of Thrones', 'George R.R. Martin and HBO'],
  ['EVE Online', 'CCP Games'],
  ['NINXA', 'Atlas project chronology'],
]

function content(t) {
  // All text and links are authored constants. No date, location or other user input is interpolated.
  const link = (href, label) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`
  const notice = (name, text) => `<li lang="en" dir="ltr"><strong>${name}</strong> · ${text}</li>`
  const license = (path, name) => link('/third-party/' + path + '.txt', name)
  return `
    <div class="credits-head">
      <div><p>${t.project}</p><h2 id="credits-heading">${t.title}</h2></div>
      <button type="button" autofocus>${t.close}</button>
    </div>
    <div class="credits-body" role="region" aria-labelledby="credits-heading" tabindex="0">
      <p class="credits-intro">${t.intro}</p>
      <h3>${t.method}</h3>
      <p>${t.calculations}</p><p>${t.limits}</p>
      <details>
        <summary>${t.sources}</summary>
        <div class="credits-links">
          ${link('https://reingold.co/calendars.shtml', t.book)}
          ${link('https://unicode.org/reports/tr35/tr35-dates.html', t.calendarData)}
          ${link('https://scia.gov.bh/MediaCenter/pressRelease/10MARCH2024.aspx', t.council)}
        </div>
      </details>
      <h3>${t.fiction}</h3>
      <p>${t.mapping}</p>
      <details id="fiction-notices">
        <summary>${t.notices}</summary>
        <div>
          <p>${t.context}</p>
          <ul>${publisherNotices.map(pair => notice(...pair)).join('')}</ul>
          <h4>${t.secondary}</h4>
          <ul>${fictionCredits.map(pair => notice(...pair)).join('')}</ul>
        </div>
      </details>
      <h3>${t.rights}</h3>
      <p>${t.art}</p><p>${t.owners}</p>
      <h3>${t.software}</h3>
      <p>${t.thanks}</p>
      <div class="credits-links">
        ${link('/third-party-licenses.md', t.listing)}
        ${license('README', t.guide)}
      </div>
      <details>
        <summary>${t.tools} · <bdi>Vite / Rolldown</bdi></summary>
        <div class="credits-links" dir="ltr" lang="en">
          ${license('vite-core-8.3.7','Vite')}
          ${license('rolldown-1.2.19','Rolldown')}
          ${license('rolldown-third-party-1.2.19','Rollup / esbuild')}
        </div>
      </details>
      <div class="credits-links" dir="ltr" lang="en">
        ${license('astronomy-engine-2.1.19','Astronomy Engine')}
        ${license('bikram-sambat-1.8.1','Bikram Sambat')}
        ${license('date-fns-1.30.1','date-fns')}
      </div>
      <h3>${t.contact}</h3>
      <p>${t.enquiries}</p>
      <div class="credits-links">${link('https://github.com/kooheji/universal-date-atlas/issues', t.link)}</div>
    </div>`
}

export function setupCredits() {
  const open = document.querySelector('#credits-open')
  const fictionOpen = document.querySelector('#fiction-credits-open')
  const status = document.querySelector('#fiction-status')
  const disclaimer = document.querySelector('#credits-disclaimer')
  const dialog = document.createElement('dialog')
  dialog.id = 'atlas-credits'
  dialog.setAttribute('aria-labelledby', 'credits-heading')
  document.body.append(dialog)
  let opener = open
  function showCredits(event) {
    opener = event.currentTarget
    const notices = dialog.querySelector('#fiction-notices')
    for (const section of dialog.querySelectorAll('details')) {
      section.open = opener === fictionOpen && section === notices
    }
    dialog.showModal()
    dialog.scrollTop = 0
    const body = dialog.querySelector('.credits-body')
    body.scrollTop = 0
    if (opener === fictionOpen) {
      // Scroll inside the dialog only. Leave the selected date and page position intact.
      const summary = notices.querySelector('summary')
      summary.focus({ preventScroll: true })
      body.scrollTop = summary.getBoundingClientRect().top - body.getBoundingClientRect().top - 12
    }
  }
  open.addEventListener('click', showCredits)
  fictionOpen.addEventListener('click', showCredits)
  dialog.addEventListener('close', () => opener.focus({ preventScroll: true }))
  return language => {
    const t = copy[language]
    open.textContent = t.title
    fictionOpen.textContent = t.title
    status.textContent = t.status
    disclaimer.textContent = t.footer
    dialog.innerHTML = content(t)
    dialog.querySelector('button').addEventListener('click', () => dialog.close())
  }
}
