export interface DocumentaryEpisode {
  id: number;
  code: string;
  title: string;
  shortTitle: string;
  timeRange: string;
  startSec: number;
  endSec: number;
  visualDirection: string;
  voiceover: string;
  keyMetricValue: string;
  keyMetricLabel: string;
  keyTakeaway: string;
  imageUrl: string;
  imageAlt: string;
  promptTitle: string;
  aiPrompt: string;
}

export const DOCUMENTARY_CHARACTER = {
  role: 'Կադրից դուրս ձայնային պատմող (Voiceover)',
  traits: 'Հստակ, բարեհամբույր և վստահելի հայերեն խոսք՝ վավերագրական պատկերների ուղեկցությամբ',
  audience: 'Հարմար է թե՛ դպրոցական, թե՛ համայնքային ներկայացման համար',
  totalDurationSec: 120,
  totalDurationLabel: '2 րոպե (5 դրվագ)',
};

export const STYLE_BASE_PROMPT =
  'Documentary style video, realistic natural lighting, authentic everyday setting, calm and credible tone, 24fps filmic look, no people, no text overlays, no watermark.';

export const MASTER_DOCUMENTARY_PROMPT = `Create a short, engaging educational documentary script in Armenian using off-camera narration over atmospheric B-roll visuals about energy saving culture in daily life and in Ashtarak, based on the provided project document ("Ինչպես մեր կենցաղում ձևավորել էներգախնայողության մշակույթ"). Include key facts: 40-50% heating/cooling, 15-20% water heating, 15-20% wasted from habits, energy saving vs. energy efficiency (LED, 1-2°C lower heating saving 6-10%), and climate impact. Divide into 5 scenes with Armenian voiceover and English presenter-free visual prompts for AI video generation.`;

export const DOCUMENTARY_EPISODES: DocumentaryEpisode[] = [
  {
    id: 1,
    code: '01',
    title: 'Մուտք և խնդրի կարևորությունը',
    shortTitle: 'Մուտք և մտածելակերպ',
    timeRange: '0:00 – 0:25',
    startSec: 0,
    endSec: 25,
    visualDirection:
      'Լուսավոր, հարմարավետ տան սենյակ ու աշխատանքային անկյուն՝ բնական առավոտյան լույսով, բույսերով և հանգիստ վավերագրական շարժումով՝ կադրից դուրս հայերեն պատմումով։',
    voiceover:
      'Էներգախնայողությունը սկսվում է մեր մտածելակերպից և դառնում ամենօրյա սովորություն։ Այն ոչ միայն կրճատում է մեր կոմունալ ծախսերը, այլև օգնում է նվազեցնել ածխածնային հետքը, պահպանել բնական ռեսուրսները և պայքարել կլիմայի գլոբալ տաքացման դեմ։',
    keyMetricValue: '3 օգուտ',
    keyMetricLabel: 'Կոմունալ խնայողություն, ռեսուրսների պահպանում, կլիմայի պաշտպանություն',
    keyTakeaway: 'Մտածելակերպից՝ ամենօրյա սովորություն',
    imageUrl: '/src/assets/images/broll_1_cozy_room_1796545294814.jpg',
    imageAlt: 'Լուսավոր և հարմարավետ տան աշխատանքային անկյուն՝ բնական լույսով և բույսերով',
    promptTitle: 'Պրոմտ 1 — Դրվագ 1 (Առօրյա լուսավոր սենյակ և մուտք)',
    aiPrompt:
      'Slow smooth documentary camera push-in through a bright, cozy modern home living room and study corner with soft morning daylight through sheer curtains, indoor plants and books, calm atmospheric B-roll, realistic depth of field.',
  },
  {
    id: 2,
    code: '02',
    title: 'Ի՞նչն է ամենաշատ էներգիան ծախսում տանը',
    shortTitle: 'Տան էներգածախսի կառուցվածքը',
    timeRange: '0:25 – 0:50',
    startSec: 25,
    endSec: 50,
    visualDirection:
      'Տան ինտերիերի կադրեր՝ պատի ջեռուցման մարտկոց, պատուհան և խոհանոցային տեխնիկա (սառնարան, լվացքի մեքենա, էլեկտրական թեյնիկ)՝ սահուն տեսախցիկային շարժումով։',
    voiceover:
      'Տան էներգածախսի ամենամեծ մասը՝ մոտ 40-ից 50 տոկոսը, բաժին է ընկնում ջեռուցմանն ու օդորակմանը, իսկ 15-ից 20 տոկոսը՝ ջրի տաքացմանը։ Հետևում են խոհանոցային ու խոշոր տեխնիկան՝ սառնարանը, լվացքի մեքենան, և սպասման ռեժիմում մնացած սարքերը։',
    keyMetricValue: '40–50% + 15–20%',
    keyMetricLabel: 'Ջեռուցում/օդորակում և ջրի տաքացում՝ տան ծախսի հիմնական մասը',
    keyTakeaway: 'Ջեռուցումը և ջրի տաքացումը միասին կազմում են ծախսի մինչև 70%-ը',
    imageUrl: '/src/assets/images/broll_2_heating_appliances_1796545294621.jpg',
    imageAlt: 'Պատի ջեռուցման մարտկոց, պատուհան, սառնարան և լվացքի մեքենա տան ներսում',
    promptTitle: 'Պրոմտ 2 — Դրվագ 2 (Ջեռուցում, ջրի տաքացում և տեխնիկա)',
    aiPrompt:
      'Smooth documentary pan across a clean contemporary home interior showing a white wall radiator beneath a sunlit window, moving toward a modern kitchen with a refrigerator, washing machine, and kettle, natural daylight, realistic environment.',
  },
  {
    id: 3,
    code: '03',
    title: 'Սովորություններ, որոնք վատնում են էներգիան',
    shortTitle: 'Անտեղի վատնման սովորություններ',
    timeRange: '0:50 – 1:15',
    startSec: 50,
    endSec: 75,
    visualDirection:
      'Խոհանոցի կադրեր՝ վարդակում միացված մնացած լիցքավորիչներ, առանց կափարիչի եռացող կաթսա, կիսաբաց սառնարանի դուռ և դատարկ սենյակում վառվող լույս։',
    voiceover:
      'Աննկատ թվացող սովորությունները՝ դատարկ սենյակում լույսը թողնելը, վարդակում մոռացված լիցքավորիչները, սառնարանի դուռը երկար բաց պահելը կամ կաթսան առանց կափարիչի եռացնելը, տարեկան կարող են ծախսերն ավելացնել մինչև 15-20 տոկոսով։',
    keyMetricValue: '15–20%',
    keyMetricLabel: 'Տարեկան ավելորդ ծախս՝ առօրյա սխալ սովորությունների պատճառով',
    keyTakeaway: 'Վարդակում մնացած լիցքավորիչը և բաց կաթսան անտեսանելի վատնում են',
    imageUrl: '/src/assets/images/broll_3_energy_waste_1796545295571.jpg',
    imageAlt: 'Խոհանոց՝ վարդակում մնացած լիցքավորիչով, կիսաբաց սառնարանով և առանց կափարիչի կաթսայով',
    promptTitle: 'Պրոմտ 3 — Դրվագ 3 (Անտեղի վատնման սովորություններ)',
    aiPrompt:
      'Candid documentary interior B-roll in a lived-in home kitchen panning across a phone charger left plugged into a wall outlet, an uncovered steaming pot on the stove, an ajar glowing refrigerator door, and an overhead light left on, authentic room lighting.',
  },
  {
    id: 4,
    code: '04',
    title: 'Էներգախնայողություն vs էներգաարդյունավետություն և պարզ քայլեր',
    shortTitle: 'Վարքագիծ և արդյունավետ ընտրություն',
    timeRange: '1:15 – 1:40',
    startSec: 75,
    endSec: 100,
    visualDirection:
      'Մոտ պլան՝ տաք լույս տվող ժամանակակից LED լամպ և պատի թվային ջերմակարգավորիչ (19°C), որը ցուցադրում է պարզ ու արդյունավետ կենցաղային ընտրությունը։',
    voiceover:
      'Էներգախնայողությունը մեր վարքագիծն է՝ օրինակ՝ ավելորդ լույսն անջատելը կամ ջեռուցումը ընդամենը մեկ-երկու աստիճանով իջեցնելը, ինչը կարող է խնայել ջեռուցման ծախսի մոտ 6-10 տոկոսը։ Իսկ էներգաարդյունավետությունը մեր ընտրությունն է՝ LED լամպերը կամ բարձր դասի տեխնիկան։',
    keyMetricValue: '6–10%',
    keyMetricLabel: 'Ջեռուցման խնայողություն՝ ջերմաստիճանը 1–2°C իջեցնելով',
    keyTakeaway: 'Խնայողությունը վարքագիծն է, արդյունավետությունը՝ տեխնիկական ընտրությունը',
    imageUrl: '/src/assets/images/broll_4_led_thermostat_1796545295700.jpg',
    imageAlt: 'Ժամանակակից LED լամպ և 19°C ցուցադրող թվային ջերմակարգավորիչ պատի վրա',
    promptTitle: 'Պրոմտ 4 — Դրվագ 4 (LED լամպ և ջերմակարգավորիչ)',
    aiPrompt:
      'Documentary close-up shot in a neat sunlit home interior focusing on a glowing warm-white LED light bulb beside a clean wall digital thermostat displaying 19 degrees Celsius, subtle camera dolly movement, natural daylight.',
  },
  {
    id: 5,
    code: '05',
    title: 'Աշտարակից՝ դեպի ավելի մեծ փոփոխություն',
    shortTitle: 'Աշտարակ և կլիմայի ապագան',
    timeRange: '1:40 – 2:00',
    startSec: 100,
    endSec: 120,
    visualDirection:
      'Աշտարակ քաղաքի լուսավոր համայնապատկեր՝ կանաչ բլուրներ, պտղատու այգիներ և տուֆաշեն տներ ոսկեժամյա բնական լույսի ներքո՝ կապելով տեղական քայլերը կլիմայի պաշտպանության հետ։',
    voiceover:
      'Կլիմայի պահպանումը սկսվում է ոչ միայն մեծ որոշումներից, այլև յուրաքանչյուրիս ամենօրյա փոքր քայլերից։ Երբ փոխում ենք սովորությունները մեր տանը և մեր համայնքում՝ Աշտարակում, ստեղծում ենք ավելի մաքուր ու կայուն ապագա։',
    keyMetricValue: 'Աշտարակ',
    keyMetricLabel: 'Համայնքային քայլերից դեպի Փարիզի համաձայնագրի նպատակներ',
    keyTakeaway: 'Յուրաքանչյուր ընտանիքի փոքր քայլը կառուցում է կայուն համայնք',
    imageUrl: '/src/assets/images/broll_5_ashtarak_panorama_1796545296528.jpg',
    imageAlt: 'Աշտարակ քաղաքի կանաչ բլուրներն ու տուֆաշեն տները լուսավոր պատշգամբից',
    promptTitle: 'Պրոմտ 5 — Դրվագ 5 (Աշտարակի համայնապատկեր և կլիմա)',
    aiPrompt:
      'Documentary closing wide shot looking out from a sunlit wooden balcony across lush green hills, fruit gardens, and pinkish volcanic tuff stone houses and church of Ashtarak town in Armenia during warm golden hour, inspiring calm filmic look.',
  },
];

export interface HabitOption {
  id: string;
  label: string;
  savingPercent: number;
  detail: string;
}

export const HABIT_OPTIONS: HabitOption[] = [
  {
    id: 'lights',
    label: 'Անջատել լույսը դատարկ սենյակներում',
    savingPercent: 4.5,
    detail: 'Վերացնում է ավելորդ լուսավորման կորուստը օրվա ընթացքում',
  },
  {
    id: 'chargers',
    label: 'Հանել լիցքավորիչներն ու սպասման սարքերը վարդակից',
    savingPercent: 4.5,
    detail: 'Կանխում է «սպասման ռեժիմի» անտեսանելի էներգածախսը',
  },
  {
    id: 'fridge',
    label: 'Սառնարանի դուռը չպահել երկար բաց',
    savingPercent: 4.0,
    detail: 'Նվազեցնում է սեղմիչի հաճախակի և ծանր աշխատանքը',
  },
  {
    id: 'lid',
    label: 'Կաթսան եռացնել կափարիչով և ճիշտ օդափոխել',
    savingPercent: 5.0,
    detail: 'Արագացնում է տաքացումը և կանխում ջերմության կորուստը',
  },
];

export interface EfficiencyUpgrade {
  id: string;
  label: string;
  savingPercent: number;
  detail: string;
}

export const EFFICIENCY_UPGRADES: EfficiencyUpgrade[] = [
  {
    id: 'led',
    label: 'LED լուսավորություն ամբողջ տանը',
    savingPercent: 6.0,
    detail: 'Սպառում է մինչև 80% պակաս էլեկտրաէներգիա, քան շիկացման լամպերը',
  },
  {
    id: 'appliances',
    label: 'Բարձր դասի (A++ / A+++) տեխնիկա',
    savingPercent: 7.0,
    detail: 'Սառնարանի և լվացքի մեքենայի երկարաժամկետ արդյունավետություն',
  },
  {
    id: 'solar',
    label: 'Արևային ջրատաքացուցիչ Աշտարակի արևային կլիմայում',
    savingPercent: 12.0,
    detail: 'Ծածկում է ջրի տաքացման (15–20%) մեծ մասը անվճար արևային էներգիայով',
  },
];
