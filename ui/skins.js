;(() => {
  const cats = {
    cinder: {
      pattern: 'solid',
      tufts: false,
      build: 0.96,
      headRoundness: 1.035,
      rumpWidth: 1.035,
      en: 'Cinder',
      zh: '黑墨团',
      breed: ['Black cat', '黑猫'],
      fur: '#19171b',
      shadow: '#211f23',
      light: '#1a171b',
      bib: '#302e30',
      ear: '#cf9e9c',
      eye: '#e5f672',
      nose: '#19171b'
    },
    miso: {
      pattern: 'point',
      tufts: false,
      build: 0.96,
      headRoundness: 1.045,
      rumpWidth: 1.045,
      en: 'Miso',
      zh: '白米酥',
      breed: ['Siamese', '暹罗猫'],
      fur: '#eee2cf',
      shadow: '#3d2c22',
      light: '#eee2d1',
      bib: '#f7edda',
      ear: '#c58f87',
      eye: '#69d1ff',
      nose: '#eee1d2'
    },
    maple: {
      pattern: 'tabby',
      tufts: false,
      build: 0.96,
      headRoundness: 1.035,
      rumpWidth: 1.04,
      en: 'Maple',
      zh: '黄菠菜',
      breed: ['Tabby', '橘白虎斑'],
      fur: '#d79754',
      shadow: '#aa632f',
      light: '#efc394',
      backStripe: '#bf8046',
      bib: '#fff4df',
      ear: '#e9ac83',
      eye: '#b7be73',
      nose: '#bd8068'
    },
    atlas: {
      pattern: 'tabby',
      tufts: true,
      build: 1.08,
      headRoundness: 1.055,
      rumpWidth: 1.06,
      en: 'Atlas',
      zh: '蓝肥咪',
      breed: ['Maine Coon', '缅因猫'],
      fur: '#9d9a96',
      shadow: '#676970',
      light: '#c6c2b7',
      bib: '#e8dfcf',
      ear: '#c99c99',
      eye: '#dab978',
      nose: '#a87977'
    },
    'sesame-milk': {
      pattern: 'tuxedo',
      chest: 'largeScarf',
      longhair: true,
      pawMarking: 'toesAndHindFeet',
      tufts: true,
      build: 1.045,
      headRoundness: 1.015,
      rumpWidth: 1.08,
      earHeight: 1.02,
      eyeSize: 1.07,
      en: 'Sesame Milk',
      zh: '芝麻奶',
      breed: ['Black-and-white longhair', '黑白长毛猫'],
      fur: '#292a30',
      shadow: '#191a20',
      light: '#55565d',
      bib: '#f1efeb',
      ear: '#777179',
      eye: '#e5be51',
      nose: '#353239'
    },
    sam: {
      pattern: 'solid',
      tufts: false,
      build: 0.94,
      headRoundness: 0.9,
      rumpWidth: 0.96,
      en: 'Sam',
      zh: '山姆',
      breed: ['OpenAI Cat', '山姆猫'],
      fur: '#f4e1d4',
      shadow: '#9a8478',
      light: '#fbf0e8',
      bib: '#faeee5',
      ear: '#e5b2a8',
      eye: '#8eb6cf',
      nose: '#d69288',
      faceShape: 'slim',
      hairStyle: 'quiff',
      hairColor: '#8f755c',
      eyeStyle: 'wide',
      eyelid: true,
      browStyle: 'calm',
      browColor: '#7d644d',
      mouthStyle: 'earnest',
      socks: '#9a9590',
      collarColor: '#98938e',
      charm: 'openai',
      charmColor: '#ffffff'
    },
    dario: {
      pattern: 'solid',
      tufts: false,
      build: 0.99,
      headRoundness: 1.0,
      rumpWidth: 1.0,
      en: 'Dario',
      zh: '达里奥',
      breed: ['Anthropic Cat', '达里奥猫'],
      earHeight: 1.09,
      fur: '#e4c294',
      shadow: '#8f6948',
      light: '#f0d5ae',
      bib: '#f5e3c6',
      ear: '#db9f8f',
      eye: '#7c8f99',
      nose: '#c68272',
      faceShape: 'highDome',
      hairStyle: 'highCurls',
      hairColor: '#3a281e',
      glasses: 'thinRound',
      glassesColor: '#3a302b',
      eyeStyle: 'solemn',
      underEye: true,
      browStyle: 'grim',
      browColor: '#3a281e',
      mouthStyle: 'grim',
      collarColor: '#cf6f4d',
      charm: 'claude',
      charmColor: '#fff5e9'
    },
    elon: {
      pattern: 'tuxedo',
      tufts: false,
      build: 1.03,
      headRoundness: 1.0,
      eyeSpacing: 1.14,
      earHeight: 1.14,
      rumpWidth: 1.02,
      en: 'Elon',
      zh: '马斯克',
      breed: ['xAI Cat', '马斯克猫'],
      fur: '#393c36',
      faceFur: '#dfdcd3',
      shadow: '#1e201d',
      light: '#4b4e47',
      bib: '#dfdcd3',
      ear: '#cab0ac',
      eye: '#7c7e79',
      nose: '#d69ba0',
      chest: 'tuxV',
      faceShape: 'square',
      hairStyle: 'undercut',
      hairColor: '#3a3029',
      eyeStyle: 'squint',
      underEye: true,
      browStyle: 'flat',
      browColor: '#3a3029',
      mouthStyle: 'smirk',
      socks: '#d9d5cc',
      collarColor: '#232524',
      charm: 'grok',
      charmColor: '#f5f6f7'
    },
    demis: {
      pattern: 'solid',
      tufts: false,
      build: 1.0,
      headRoundness: 1.08,
      rumpWidth: 1.02,
      en: 'Demis',
      zh: '戴密斯',
      breed: ['DeepMind Cat', '戴密斯猫'],
      fur: '#deb986',
      shadow: '#886d4c',
      light: '#edd0a4',
      bib: '#f4e3c5',
      ear: '#d69d8c',
      eye: '#563925',
      nose: '#b67a64',
      faceShape: 'broadDome',
      hairStyle: 'croppedM',
      hairColor: '#312621',
      templeGrey: '#8f8b85',
      eyeStyle: 'almond',
      browStyle: 'soft',
      browColor: '#312621',
      mouthStyle: 'smile',
      socks: '#26344f',
      collarColor: '#24314a',
      charm: 'gemini',
      charmColor: '#4285f4'
    }
  }
// An extended coat keeps a base pattern understood by older skin files.
  const coats = {
    solid: ['纯色','Solid','solid'], tabby: ['鱼骨虎斑','Mackerel tabby','tabby'],
    classic: ['经典虎斑 · 大理石','Classic tabby','solid'], spotted: ['斑点虎斑','Spotted tabby','solid'],
    rosette: ['玫瑰豹纹','Rosetted','solid'], ticked: ['麻纹 · 阿比色','Ticked tabby','solid'],
    tuxedo: ['燕尾服','Tuxedo','tuxedo'], bicolor: ['双色 · 开脸','Bicolor blaze','tuxedo'],
    harlequin: ['高白花斑','Harlequin','tuxedo'], van: ['梵花 · 头尾着色','Van','tuxedo'],
    tortie: ['玳瑁','Tortoiseshell','solid'], torbie: ['玳瑁虎斑','Patched tabby','tabby'],
    calico: ['三花','Calico','tuxedo'], point: ['重点色','Colorpoint','point'],
    mitted: ['手套重点色','Mitted point','point'], maskV: ['倒 V 双色重点','Bicolor point','point'],
    lynx: ['山猫重点色','Lynx point','point'], shaded: ['渐层','Shaded','solid'],
    chinchilla: ['毛尖色 · 金吉拉','Shell / chinchilla','solid'], smoke: ['烟色','Smoke','solid'],
    mink: ['貂色','Mink','point'], sepia: ['乌褐色','Sepia','point']
  }
  // Fur, markings, chest, secondary patch, iris and nose.
  const palettes = {
    blueWhite: ['蓝白','Blue & white','7b8998','4e5d70','fcf5e9','cfaa85','d5a054','a16e69'],
    blue: ['蓝灰','Blue','89949e','485964','c6cbcb','afaeb5','98bc7c','72626b'],
    silver: ['银灰','Silver','c8c9c4','565a60','f7f4e9','a6a192','a9be86','997c78'],
    brown: ['棕褐','Brown','b39372','544638','efe2ca','d4a366','b6b674','ab7669'],
    gold: ['金色','Golden','dec497','956d46','fff3db','c8894d','87b69b','b88276'],
    black: ['乌黑','Black','38363b','211e25','f8f1e6','b2815c','cdb46c','65525b'],
    white: ['雪白','White','f5f0e8','c4bcb5','fffcf4','d7bba9','88b9cb','c78f91'],
    orange: ['橘红','Red','dba05e','9e5e37','fff1d7','be783e','b4b676','bc8175'],
    cream: ['奶油','Cream','e4c8a3','b4906d','fcf1df','d5ad7b','cca76c','bd9190'],
    cinnamon: ['肉桂','Cinnamon','bc8a67','865b45','f0dcca','d6a174','b7bc74','ac7c6f'],
    chocolate: ['巧克力','Chocolate','8b6a5d','533f3a','e9dacb','ba9478','c3b275','a77f77'],
    lilac: ['丁香灰','Lilac','b2a6ae','887b88','ece5e2','c7ad9f','bbc68d','aa838b'],
    fawn: ['浅鹿色','Fawn','d2baa4','a88b79','f5e6d7','dfb98e','b9bd86','b28380'],
    charcoal: ['炭灰','Charcoal','827c78','443e41','d3cabe','a69180','a6ba84','8e6a6f'],
    seal: ['海豹重点','Seal point','e9dbca','60483f','fff6e8','bca68f','87bed4','896964'],
    bluePoint: ['蓝重点','Blue point','e2e2de','748493','f7f4e9','b8c5c9','8abfd5','97828b'],
    flame: ['火焰重点','Flame point','f6e8d5','ce9360','fffaeb','dcaf85','91c9de','c38a8c'],
    chocoPoint: ['巧克力重点','Chocolate point','f3e5d3','89695a','fff6e7','c2a088','87bfd7','a57b78'],
    lilacPoint: ['丁香重点','Lilac point','eee8e2','aa98a5','fff6ef','cdbcc3','9ac9db','ba919e'],
    tricolor: ['黑橘白','Black, red & white','f6ebda','45424a','fff7e9','d39457','b0b775','bd8581'],
    dilute: ['蓝乳白','Blue, cream & white','f5ede3','85909d','fff7ed','dcb68e','aab894','be8e90'],
    tortoise: ['黑玳瑁','Black tortie','504348','302c32','b79b81','d09556','c4b774','9c7474'],
    blueCream: ['蓝乳玳瑁','Blue tortie','9396a1','697283','e4dcd2','dfbd9b','b6bd8a','ad8f91'],
    copper: ['红铜','Ruddy','c49061','614633','edd3ad','c18050','a5b078','ab7569'],
    pearl: ['珍珠银白','Silver shell','e6e6df','969da1','fffaf0','c9c8bf','88b3a0','bc8e8c'],
    amber: ['琥珀','Amber','c79455','795431','f6dfb9','d5a768','a9b581','ad7e68'],
    rose: ['暖粉肤色','Warm pink','dcb6a6','aa847d','f3d8c7','c89a91','abc3a2','b78580']
  }
  const chestStyles = {
    auto: ['随花纹','Match coat'], none: ['全毛','Unmarked chest'],
    cardigan: ['开衫','Open cardigan'], smallScarf: ['小围巾','Small ruff'],
    largeScarf: ['大围巾','Large ruff'], locket: ['月牙斑','Crescent locket'],
    tie: ['领带','Necktie'], tuxV: ['燕尾V领','Tuxedo V']
  }
  const shapesByBreed = {
    domestic: {}, round: {headRoundness:1.145,earHeight:.87,eyeSize:1.06,build:1.11,rumpWidth:1.1},
    forest: {tufts:true,headRoundness:1.06,earHeight:1.10,build:1.13,rumpWidth:1.10},
    plush: {headRoundness:1.10,earHeight:.93,eyeSize:1.04,build:1.06,rumpWidth:1.09},
    flat: {headRoundness:1.15,earHeight:.85,eyeSize:1.12,eyeSpacing:1.05,build:1.09},
    oriental: {headRoundness:.87,earHeight:1.15,eyeSize:.93,build:.87,rumpWidth:.89},
    athletic: {headRoundness:.97,eyeSpacing:1.04,earHeight:1.05,build:1.05},
    rex: {headRoundness:.91,earHeight:1.15,eyeSize:1.11,build:.91},
    bare: {headRoundness:.91,earHeight:1.15,eyeSize:1.07,eyeSpacing:1.06,build:.94},
    fold: {headRoundness:1.14,earHeight:.87,eyeSize:1.08,build:1.06},
    curl: {headRoundness:1.03,earHeight:1.08,build:.97},
    short: {headRoundness:1.10,earHeight:.96,build:1.07,rumpWidth:1.08},
    bob: {headRoundness:1.04,build:1.04}, manx: {headRoundness:1.12,build:1.09,rumpWidth:1.14}
  }
  // Each row is a starting appearance. Coat and color remain independently editable.
  const breeds = [
    ['英国短毛猫','British Shorthair','round','bicolor','blueWhite','海盐','Sea Salt'],
    ['中华田园猫','Chinese domestic shorthair','domestic','calico','tricolor','花生','Peanut'],
    ['美国短毛猫','American Shorthair','round','classic','silver','银币','Sterling'],
    ['布偶猫','Ragdoll','plush','maskV','seal','棉花','Cotton'],
    ['缅因猫','Maine Coon','forest','tabby','brown','松果','Pinecone'],
    ['暹罗猫','Siamese','oriental','point','seal','摩卡','Mocha'],
    ['孟加拉豹猫','Bengal','athletic','rosette','gold','琥珀','Amber'],
    ['中国狸花猫','Chinese Li Hua','athletic','tabby','brown','麦穗','Barley'],
    ['波斯猫','Persian','flat','chinchilla','pearl','珍珠','Pearl'],
    ['异国短毛猫','Exotic Shorthair','flat','bicolor','orange','杏仁','Almond'],
    ['俄罗斯蓝猫','Russian Blue','oriental','solid','blue','青瓷','Celadon'],
    ['德文卷毛猫','Devon Rex','rex','tortie','tortoise','榛果','Hazel'],
    ['苏格兰折耳猫','Scottish Fold','fold','solid','blueWhite','栗子','Chestnut'],
    ['阿比西尼亚猫','Abyssinian','athletic','ticked','copper','红茶','Rooibos'],
    ['挪威森林猫','Norwegian Forest Cat','forest','torbie','tortoise','枫叶','Maple Leaf'],
    ['西伯利亚猫','Siberian','forest','classic','brown','可可','Cocoa'],
    ['斯芬克斯猫','Sphynx','bare','solid','rose','桃子','Peach'],
    ['曼基康猫','Munchkin','short','bicolor','cream','麦芽','Malt'],
    ['伯曼猫','Birman','plush','mitted','seal','白袜','Mittens'],
    ['缅甸猫','Burmese','round','sepia','chocolate','松露','Truffle'],
    ['孟买猫','Bombay','athletic','solid','black','黑曜','Onyx'],
    ['东方短毛猫','Oriental Shorthair','oriental','solid','chocolate','咖啡','Coffee'],
    ['金吉拉猫','Chinchilla Persian','flat','chinchilla','gold','金粟','Millet'],
    ['英国长毛猫','British Longhair','plush','shaded','gold','黄油','Butter'],
    ['喜马拉雅猫','Himalayan','flat','point','bluePoint','云朵','Cloud'],
    ['重点色西伯利亚猫','Neva Masquerade','forest','lynx','seal','雪松','Cedar'],
    ['沙特尔猫','Chartreux','round','solid','blueWhite','雨石','Pebble'],
    ['土耳其梵猫','Turkish Van','plush','van','orange','杏花','Apricot'],
    ['土耳其安哥拉猫','Turkish Angora','plush','solid','white','白羽','Feather'],
    ['日本短尾猫','Japanese Bobtail','bob','calico','tricolor','招福','Fortune'],
    ['埃及猫','Egyptian Mau','athletic','spotted','silver','月石','Moonstone'],
    ['索马里猫','Somali','plush','ticked','copper','肉桂','Cassia'],
    ['美国卷耳猫','American Curl','curl','tuxedo','black','芝麻','Sesame'],
    ['康沃尔卷毛猫','Cornish Rex','rex','harlequin','cinnamon','卷卷','Curls'],
    ['塞尔凯克卷毛猫','Selkirk Rex','rex','shaded','cream','燕麦','Oat'],
    ['东奇尼猫','Tonkinese','athletic','mink','chocolate','太妃','Toffee'],
    ['巴厘猫','Balinese','oriental','point','lilacPoint','紫藤','Wisteria'],
    ['新加坡猫','Singapura','athletic','ticked','fawn','豆蔻','Nutmeg'],
    ['科拉特猫','Korat','athletic','solid','blue','青苔','Moss'],
    ['奥西猫','Ocicat','athletic','spotted','cinnamon','焦糖','Caramel'],
    ['曼岛猫','Manx','manx','tabby','orange','柿子','Persimmon'],
    ['褴褛猫','Ragamuffin','plush','bicolor','dilute','糖霜','Icing'],
    ['萨凡纳猫','Savannah','athletic','spotted','brown','麦田','Wheat'],
    ['彼得秃猫','Peterbald','bare','point','seal','奶茶','Chai'],
    ['拉波卷毛猫','LaPerm','rex','torbie','blueCream','毛栗','Burr'],
    ['雪鞋猫','Snowshoe','athletic','maskV','seal','踏雪','Snowstep'],
    ['美国短尾猫','American Bobtail','bob','classic','brown','橡果','Acorn'],
    ['美国硬毛猫','American Wirehair','athletic','tabby','silver','银针','Needle'],
    ['欧洲缅甸猫','European Burmese','athletic','sepia','cinnamon','板栗','Conker'],
    ['哈瓦那棕猫','Havana Brown','oriental','solid','chocolate','可颂','Brioche'],
    ['重点色短毛猫','Colorpoint Shorthair','oriental','lynx','flame','蜜桃','Nectarine'],
    ['英国波米拉猫','Burmilla','athletic','shaded','pearl','银露','Dew'],
    ['玩具虎猫','Toyger','athletic','tabby','amber','琥纹','Tiger Eye'],
    ['长毛家猫','Domestic Longhair','plush','smoke','charcoal','烟雨','Drizzle'],
    ['西姆里克猫','Cymric','manx','tuxedo','black','墨豆','Inkbean'],
    ['泰国御猫（考曼尼）','Khao Manee','athletic','solid','white','白玉','Jade'],
    ['里科伊猫','Lykoi','oriental','smoke','charcoal','小狼','Wolfie'],
    ['苏格兰立耳猫','Scottish Straight','round','shaded','gold','蜂蜜','Honey'],
    ['山东狮子猫','Shandong Lion Cat','plush','solid','white','雪球','Snowball']
  ]

  const fields = ['fur', 'shadow', 'light', 'bib', 'ear', 'eye', 'nose']
  function validate(obj) {
    if (
      !obj ||
      obj.version !== 1 ||
      typeof obj.id !== 'string' ||
      !/^[a-z][a-z0-9-]{0,31}$/.test(obj.id)
    )
      throw Error('id')
    const p = obj.skin
    if (
      !p ||
      !['solid', 'tuxedo', 'point', 'tabby'].includes(p.pattern) ||
      typeof p.tufts !== 'boolean' ||
      !Number.isFinite(p.build) ||
      p.build < 0.85 ||
      p.build > 1.15
    )
      throw Error('shape')
    if (p.marking !== undefined && (typeof p.marking !== 'string' || !Object.hasOwn(coats,p.marking) || coats[p.marking][2] !== p.pattern))
      throw Error('marking')
    if (p.chest !== undefined && (typeof p.chest !== 'string' || !Object.hasOwn(chestStyles,p.chest))) throw Error('chest')
    if (p.profile !== undefined && (typeof p.profile !== 'string' || !Object.hasOwn(shapesByBreed,p.profile))) throw Error('profile')
    if (p.longhair !== undefined && typeof p.longhair !== 'boolean') throw Error('shape')
    if (p.pawMarking !== undefined && p.pawMarking !== 'toesAndHindFeet') throw Error('marking')
    if (p.accent !== undefined && (typeof p.accent !== 'string' || !/^#[a-f0-9]{6}$/i.test(p.accent))) throw Error('color')
    for (const key of [
      'faceFur',
      'hairColor',
      'templeGrey',
      'glassesColor',
      'browColor',
      'socks',
      'collarColor',
      'charmColor'
    ]) {
      if (p[key] !== undefined && (typeof p[key] !== 'string' || !/^#[a-f0-9]{6}$/i.test(p[key])))
        throw Error('color')
    }
    const enums = {
      faceShape: ['slim', 'highDome', 'square', 'broadDome'],
      hairStyle: ['quiff', 'highCurls', 'undercut', 'croppedM'],
      glasses: ['thinRound'],
      eyeStyle: ['wide', 'solemn', 'squint', 'almond'],
      browStyle: ['calm', 'grim', 'flat', 'soft'],
      mouthStyle: ['earnest', 'grim', 'smirk', 'smile'],
      charm: ['openai', 'claude', 'grok', 'gemini']
    }
    for (const [key, allowed] of Object.entries(enums)) {
      if (p[key] !== undefined && !allowed.includes(p[key])) throw Error('face')
    }
    for (const key of ['eyelid', 'underEye']) {
      if (p[key] !== undefined && typeof p[key] !== 'boolean') throw Error('face')
    }
    for (const value of [p.headRoundness, p.rumpWidth]) {
      if (
        value !== undefined &&
        (!Number.isFinite(value) || value < 0.85 || value > 1.15)
      )
        throw Error('shape')
    }
    for (const key of ['eyeSize', 'eyeSpacing', 'earHeight']) {
      const value = p[key]
      if (value !== undefined && (!Number.isFinite(value) || value < 0.85 || value > 1.15))
        throw Error('face')
    }
    for (const key of fields)
      if (typeof p[key] !== 'string' || !/^#[a-f0-9]{6}$/i.test(p[key]))
        throw Error('color')
    if (
      p.backStripe !== undefined &&
      (typeof p.backStripe !== 'string' ||
        !/^#[a-f0-9]{6}$/i.test(p.backStripe))
    ) {
      throw Error('color')
    }
    const name = (v) =>
      typeof v === 'string' &&
      v.trim() &&
      [...v].length <= 35 &&
      !/[\x00-\x1f]/.test(v)
    if (
      !name(p.zh) ||
      !name(p.en) ||
      !Array.isArray(p.breed) ||
      p.breed.length !== 2 ||
      !p.breed.every(name)
    )
      throw Error('name')
    const skin = {
      pattern: p.pattern,
      ...(p.chest && p.chest !== 'auto' ? {chest:p.chest} : {}),
      ...(p.marking ? {marking:p.marking} : {}),
      ...(p.accent ? {accent:p.accent} : {}),
      ...(p.profile ? {profile:p.profile} : {}),
      ...(p.longhair !== undefined ? {longhair:p.longhair} : {}),
      ...(p.pawMarking ? {pawMarking:p.pawMarking} : {}),
      ...(p.backStripe ? { backStripe: p.backStripe } : {}),
      ...(p.faceFur ? { faceFur: p.faceFur } : {}),
      ...(p.faceShape ? { faceShape: p.faceShape } : {}),
      ...(p.hairStyle ? { hairStyle: p.hairStyle } : {}),
      ...(p.hairColor ? { hairColor: p.hairColor } : {}),
      ...(p.templeGrey ? { templeGrey: p.templeGrey } : {}),
      ...(p.glasses ? { glasses: p.glasses } : {}),
      ...(p.glassesColor ? { glassesColor: p.glassesColor } : {}),
      ...(p.eyeStyle ? { eyeStyle: p.eyeStyle } : {}),
      ...(p.eyelid !== undefined ? { eyelid: p.eyelid } : {}),
      ...(p.underEye !== undefined ? { underEye: p.underEye } : {}),
      ...(p.browStyle ? { browStyle: p.browStyle } : {}),
      ...(p.browColor ? { browColor: p.browColor } : {}),
      ...(p.mouthStyle ? { mouthStyle: p.mouthStyle } : {}),
      ...(p.socks ? { socks: p.socks } : {}),
      ...(p.collarColor ? { collarColor: p.collarColor } : {}),
      ...(p.charm ? { charm: p.charm } : {}),
      ...(p.charmColor ? { charmColor: p.charmColor } : {}),
      tufts: p.tufts,
      build: p.build,
      headRoundness: p.headRoundness ?? 1,
      rumpWidth: p.rumpWidth ?? 1,
      zh: p.zh,
      en: p.en,
      breed: p.breed.slice()
    }
    for (const key of ['eyeSize', 'eyeSpacing', 'earHeight'])
      if (p[key] !== undefined) skin[key] = p[key]
    for (const k of fields) skin[k] = p[k]
    return { version: 1, id: obj.id, skin }
  }
  // The renderer also keeps old portraits for handover animations.
  // Only saved custom skins belong in the selectable roster.
  const builtins = Object.keys(cats)
  function roster({ skins = {}, expelled = [] }) {
    return Object.fromEntries([
      ...builtins.filter(id => !expelled.includes(id)).map(id => [id, cats[id]]),
      ...Object.entries(skins)
    ])
  }
  const api = { roster, cats, validate, coats, palettes, breeds, shapesByBreed, chestStyles }
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  else globalThis.PawSkins = api
})()
