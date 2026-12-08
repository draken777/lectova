// Privacy Policy and Terms of Service in each UI language.
// A section is a heading plus blocks: a string is a paragraph, a string[] is a bullet list.
// "{email}" is replaced with the contact email.
import type { Locale } from "@/lib/i18n";

export type LegalSection = { heading?: string; blocks: (string | string[])[] };
export type LegalDoc = { title: string; updated: string; sections: LegalSection[] };

export const LEGAL_DATE = { en: "December 8, 2026", az: "8 dekabr 2026", ru: "8 декабря 2026 г." };

export const PRIVACY: Record<Locale, LegalDoc> = {
  en: {
    title: "Privacy Policy",
    updated: "Last updated",
    sections: [
      { blocks: ["Lectova is a student project that turns photos of lecture whiteboards into notes. This page explains what we collect, why, and what you can do about it."] },
      {
        heading: "What we collect",
        blocks: [
          [
            "Your account: email address, and your name and profile picture if you sign in with Google.",
            "Your setup: semester start date, time zone, classes and weekly class times.",
            "Your content: the board photos you upload and the notes made from them.",
          ],
          "We do not collect your contacts, location or anything else from your phone.",
        ],
      },
      {
        heading: "How we use it",
        blocks: [
          [
            "To log you in and keep your notes private to your account.",
            "To file each photo under the right class and week.",
            "To turn your photos into notes with AI.",
          ],
          "We do not sell your data and we do not show ads.",
        ],
      },
      {
        heading: "Who processes it",
        blocks: [
          [
            "Supabase stores your account, classes, photos and notes.",
            "Anthropic (Claude API) receives your board photos to write the notes. Under Anthropic's commercial terms, API data is not used to train their models.",
            "Google handles sign-in if you choose “Continue with Google”. We only get your email, name and profile picture.",
            "Vercel hosts the website.",
          ],
        ],
      },
      { heading: "Sharing", blocks: ["Your notes are private. If you create a share link for a note, anyone with that link can view that one note."] },
      {
        heading: "Deleting your data",
        blocks: ["You can delete any note (and its photos) in the app. To delete your whole account and all its data, email {email} and we will do it within 30 days."],
      },
      { heading: "Contact", blocks: ["Questions? Email {email}."] },
    ],
  },
  az: {
    title: "Məxfilik siyasəti",
    updated: "Son yenilənmə",
    sections: [
      { blocks: ["Lectova mühazirə lövhələrinin şəkillərini qeydlərə çevirən tələbə layihəsidir. Bu səhifədə nəyi topladığımızı, nə üçün topladığımızı və bununla bağlı nə edə biləcəyinizi izah edirik."] },
      {
        heading: "Nəyi toplayırıq",
        blocks: [
          [
            "Hesabınız: e-poçt ünvanı, Google ilə daxil olsanız, adınız və profil şəkliniz.",
            "Ayarlarınız: semestrin başlama tarixi, saat qurşağı, fənlər və həftəlik dərs vaxtları.",
            "Məzmununuz: yüklədiyiniz lövhə şəkilləri və onlardan hazırlanan qeydlər.",
          ],
          "Kontaktlarınızı, yerləşdiyiniz yeri və ya telefonunuzdakı başqa məlumatları toplamırıq.",
        ],
      },
      {
        heading: "Necə istifadə edirik",
        blocks: [
          [
            "Hesabınıza daxil olmaq və qeydlərinizi yalnız sizin üçün gizli saxlamaq üçün.",
            "Hər şəkli düzgün fənn və həftəyə yerləşdirmək üçün.",
            "Şəkillərinizi süni intellektlə qeydlərə çevirmək üçün.",
          ],
          "Məlumatlarınızı satmırıq və reklam göstərmirik.",
        ],
      },
      {
        heading: "Məlumatları kim emal edir",
        blocks: [
          [
            "Supabase hesabınızı, fənlərinizi, şəkillərinizi və qeydlərinizi saxlayır.",
            "Anthropic (Claude API) qeydləri yazmaq üçün lövhə şəkillərinizi alır. Anthropic-in kommersiya şərtlərinə görə API məlumatları onların modellərini öyrətmək üçün istifadə olunmur.",
            "“Google ilə davam et” seçsəniz, girişi Google həyata keçirir. Biz yalnız e-poçtunuzu, adınızı və profil şəklinizi alırıq.",
            "Vercel saytı yerləşdirir (hostinq).",
          ],
        ],
      },
      { heading: "Paylaşma", blocks: ["Qeydləriniz gizlidir. Bir qeyd üçün paylaşma linki yaratsanız, həmin linki olan hər kəs yalnız o qeydi görə bilər."] },
      {
        heading: "Məlumatların silinməsi",
        blocks: ["İstənilən qeydi (və onun şəkillərini) tətbiqdə silə bilərsiniz. Bütün hesabınızı və məlumatlarınızı silmək üçün {email} ünvanına yazın, 30 gün ərzində siləcəyik."],
      },
      { heading: "Əlaqə", blocks: ["Sualınız var? {email} ünvanına yazın."] },
    ],
  },
  ru: {
    title: "Политика конфиденциальности",
    updated: "Последнее обновление",
    sections: [
      { blocks: ["Lectova — студенческий проект, который превращает фото лекционных досок в конспекты. Здесь объясняется, какие данные мы собираем, зачем и что вы можете с ними сделать."] },
      {
        heading: "Что мы собираем",
        blocks: [
          [
            "Аккаунт: адрес эл. почты, а также имя и фото профиля, если вы входите через Google.",
            "Настройки: дату начала семестра, часовой пояс, предметы и расписание пар.",
            "Ваши материалы: загруженные фото доски и сделанные по ним конспекты.",
          ],
          "Мы не собираем ваши контакты, геолокацию и другие данные с телефона.",
        ],
      },
      {
        heading: "Как мы их используем",
        blocks: [
          [
            "Чтобы вы могли войти и ваши конспекты были видны только вам.",
            "Чтобы разложить каждое фото по нужному предмету и неделе.",
            "Чтобы превратить ваши фото в конспекты с помощью ИИ.",
          ],
          "Мы не продаём ваши данные и не показываем рекламу.",
        ],
      },
      {
        heading: "Кто обрабатывает данные",
        blocks: [
          [
            "Supabase хранит ваш аккаунт, предметы, фото и конспекты.",
            "Anthropic (Claude API) получает фото доски, чтобы написать конспект. По коммерческим условиям Anthropic данные из API не используются для обучения их моделей.",
            "Google обеспечивает вход, если вы выбираете «Продолжить с Google». Мы получаем только почту, имя и фото профиля.",
            "Vercel размещает сайт.",
          ],
        ],
      },
      { heading: "Доступ по ссылке", blocks: ["Ваши конспекты закрыты. Если вы создадите ссылку на конспект, любой, у кого она есть, сможет посмотреть только этот конспект."] },
      {
        heading: "Удаление данных",
        blocks: ["Любой конспект (вместе с фото) можно удалить в приложении. Чтобы удалить весь аккаунт и все данные, напишите на {email} — мы сделаем это в течение 30 дней."],
      },
      { heading: "Контакты", blocks: ["Есть вопросы? Пишите на {email}."] },
    ],
  },
};

export const TERMS: Record<Locale, LegalDoc> = {
  en: {
    title: "Terms of Service",
    updated: "Last updated",
    sections: [
      { blocks: ["By using Lectova you agree to these terms. They are short on purpose."] },
      { heading: "The service", blocks: ["Lectova turns photos of lecture boards into notes and organizes them by class and week. It is a free student project and may change, pause or stop at any time."] },
      { heading: "Your account", blocks: [["Keep your login safe. You are responsible for what happens in your account.", "One person per account."]] },
      {
        heading: "Your content",
        blocks: [
          [
            "You own the photos you upload and the notes made from them.",
            "You give us permission to store and process them only to run the service for you.",
            "Only upload photos you are allowed to take and share. Respect your university's rules.",
            "Don't upload anything illegal, or photos of people who haven't agreed to it.",
          ],
        ],
      },
      { heading: "AI notes can be wrong", blocks: ["Notes are written by AI and can contain mistakes, especially with messy handwriting. Always check them against your lecture and course materials. Lectova is a study aid, not a replacement for attending class."] },
      { heading: "No warranty", blocks: ["Lectova is provided “as is”, without warranties. We are not liable for lost notes, wrong notes or exam results. Keep your own copy of anything important."] },
      { heading: "Ending", blocks: ["You can stop using Lectova at any time and ask us to delete your data. We may close accounts that misuse the service."] },
      { heading: "Contact", blocks: ["Email {email}."] },
    ],
  },
  az: {
    title: "İstifadə şərtləri",
    updated: "Son yenilənmə",
    sections: [
      { blocks: ["Lectova-dan istifadə etməklə bu şərtlərlə razılaşırsınız. Onları qəsdən qısa yazmışıq."] },
      { heading: "Xidmət", blocks: ["Lectova mühazirə lövhələrinin şəkillərini qeydlərə çevirir və onları fənn və həftəyə görə sıralayır. Bu pulsuz tələbə layihəsidir və istənilən vaxt dəyişə, dayandırıla və ya bağlana bilər."] },
      { heading: "Hesabınız", blocks: [["Giriş məlumatlarınızı qoruyun. Hesabınızda baş verənlərə görə siz cavabdehsiniz.", "Bir hesab — bir nəfər."]] },
      {
        heading: "Məzmununuz",
        blocks: [
          [
            "Yüklədiyiniz şəkillər və onlardan hazırlanan qeydlər sizə məxsusdur.",
            "Onları yalnız xidməti sizin üçün işlətmək məqsədilə saxlamağa və emal etməyə icazə verirsiniz.",
            "Yalnız çəkməyə və paylaşmağa icazəniz olan şəkilləri yükləyin. Universitetinizin qaydalarına əməl edin.",
            "Qanunsuz heç nə və razılığı olmayan insanların şəkillərini yükləməyin.",
          ],
        ],
      },
      { heading: "Süni intellekt səhv edə bilər", blocks: ["Qeydləri süni intellekt yazır və xüsusilə səliqəsiz xətt olduqda səhvlər ola bilər. Onları həmişə mühazirə və dərs materialları ilə yoxlayın. Lectova dərsə köməkçidir, dərsə getməyin əvəzi deyil."] },
      { heading: "Zəmanət yoxdur", blocks: ["Lectova “olduğu kimi”, heç bir zəmanət olmadan təqdim olunur. İtirilmiş və ya səhv qeydlərə, imtahan nəticələrinə görə məsuliyyət daşımırıq. Vacib şeylərin öz nüsxəsini saxlayın."] },
      { heading: "Xitam", blocks: ["Lectova-dan istifadəni istənilən vaxt dayandırıb məlumatlarınızın silinməsini istəyə bilərsiniz. Xidmətdən sui-istifadə edən hesabları bağlaya bilərik."] },
      { heading: "Əlaqə", blocks: ["E-poçt: {email}."] },
    ],
  },
  ru: {
    title: "Условия использования",
    updated: "Последнее обновление",
    sections: [
      { blocks: ["Пользуясь Lectova, вы соглашаетесь с этими условиями. Они специально короткие."] },
      { heading: "Сервис", blocks: ["Lectova превращает фото лекционных досок в конспекты и раскладывает их по предметам и неделям. Это бесплатный студенческий проект, он может измениться, приостановиться или закрыться в любой момент."] },
      { heading: "Ваш аккаунт", blocks: [["Берегите данные для входа. Вы отвечаете за то, что происходит в вашем аккаунте.", "Один аккаунт — один человек."]] },
      {
        heading: "Ваши материалы",
        blocks: [
          [
            "Загруженные фото и сделанные по ним конспекты принадлежат вам.",
            "Вы разрешаете нам хранить и обрабатывать их только для работы сервиса.",
            "Загружайте только те фото, которые вам можно снимать и публиковать. Соблюдайте правила вашего университета.",
            "Не загружайте ничего незаконного и фото людей без их согласия.",
          ],
        ],
      },
      { heading: "ИИ может ошибаться", blocks: ["Конспекты пишет ИИ, и в них могут быть ошибки, особенно при неразборчивом почерке. Всегда сверяйте их с лекцией и материалами курса. Lectova — помощник в учёбе, а не замена посещению занятий."] },
      { heading: "Без гарантий", blocks: ["Lectova предоставляется «как есть», без гарантий. Мы не отвечаем за потерянные или неверные конспекты и результаты экзаменов. Сохраняйте копии всего важного."] },
      { heading: "Прекращение", blocks: ["Вы можете в любой момент перестать пользоваться Lectova и попросить удалить ваши данные. Мы можем закрыть аккаунты, которые злоупотребляют сервисом."] },
      { heading: "Контакты", blocks: ["Почта: {email}."] },
    ],
  },
};
