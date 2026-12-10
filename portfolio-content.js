// Numbered WebP files and their optional previews live under assets/portfolio/.
function numberedPhotos(folder, titles, {caption, artist, previews = false, numbers} = {}) {
  return titles.map((title, index) => {
    const path = 'assets/portfolio/' + folder + '/' + String(numbers?.[index] ?? index + 1).padStart(2, '0');
    return {
      src: path + '.webp',
      title,
      alt: title,
      description: caption,
      ...(artist && {artist}),
      ...(previews && {previewSrc: path + '-preview.webp'})
    };
  });
}

// Keep source filenames stable while ordering and numbering each brand's archive.
const rackBrands = [
  {brand:'OYOO', numbers:[13, 15, 1, 3]},
  {brand:'無南 WUVNEN', numbers:[
    2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 28, 29, 30, 31, 32, 33, 34, 43, 44, 45, 46, 47, 48
  ]},
  {brand:'MONGOL SUPER DRINKER', numbers:[16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27]},
  {brand:'LOXKI', numbers:[36, 37, 38, 39, 40, 41, 42, 35]}
];
const rackPhotos = rackBrands.flatMap(({brand, numbers}) => numberedPhotos(
  'rack',
  numbers.map((_, index) => brand + ' · 项目档案 ' + String(index + 1).padStart(2, '0')),
  {numbers, previews:true}
));

const sculptureTitle = '上木一 Kamiki Joe艺术品拍摄';
const rackTitle = 'Clothing Brands｜LookBook';

window.UNDES_PORTFOLIO = {
  computer: {title:'电商页面设计作品集',photos:numberedPhotos('computer', [
    'Tokyo Lifestyle 网站页面设计', '产品细节图 1', '产品细节图 2', '产品细节图 3'
  ])},
  shelf: { title:'日常与收藏', photos:[] },
  alcohol: {title:'酒类品牌平面设计',mode:'flex',description:'酒类活动海报、酒单与节气平面设计。',photos:numberedPhotos('alcohol', [
    'Tokyo Lifestyle X DASSAI 联名海报', 'Tokyo Lifestyle X DASSAI 联名海报', '酒单设计',
    '酒单设计', '酒单设计', '松山·葫芦里 活动详情', '松山葫芦里 · 新酒上枪海报', '松山葫芦里 · 冬至海报'
  ])},
  camera: {title:'摄影作品集 · 胶片与中画幅',mode:'gallery',eyebrow:'A WALK THROUGH PHOTOGRAPHS',headline:'光经过的地方。',photos:numberedPhotos('camera', [
    '海边的悬崖', '金色海岸', '黄昏的牧场', '暮色里的河湾', '草原日出', '林间的马群',
    '晨雾中的两人', '晨雾与飞鸟', '逆光中的身影', '山坡上的行人', '晨光中的聚会',
    '草原肖像', '草地上的合影', '树荫下的马', '雾中的小屋', '原野里的树', '旧屋的窗',
    '黑白组照 · 日常', '黑白组照 · 建筑', '黑白组照 · 肖像', '黑白组照 · 细节',
    '地平线组照 01', '地平线组照 02', '地平线组照 03', '地平线组照 04',
    '草垛旁 · 近景', '草垛旁 · 远景'
  ], {previews:true})},
  largeCamera: {title:'大画幅摄影作品集',mode:'viewfinder',eyebrow:'THROUGH THE LARGE FORMAT CAMERA',headline:'还原细节的真实性',description:'大画幅摄影中的人物、树木与风景。',photos:numberedPhotos('large-camera', [
    '黑白肖像 01', '黑白肖像 02', '黑白肖像 03', '黑白肖像组照', '树洞', '分枝', '树干纹理',
    '弯曲的枝干', '林边的船与羊群', '黑白肖像 04', '黑白肖像 05'
  ])},
  resume: {title:'个人档案与简历',mode:'profile',eyebrow:'THE PERSON BEHIND UNDES',headline:'关于我，也关于日常。',documentUrl:'',sections:[],photos:[
    {src:'assets/portfolio/portrait-cutout.png',title:'个人照片',cutout:true,alt:'戴眼镜、穿深色西装和运动鞋的全身人像'},
    ...numberedPhotos('resume', ['简历与作品集封面', '个人简历'], {caption:'工卡个人档案，可打开大图查看文字。'})
  ]},
  rack: {title:rackTitle,headline:rackTitle,mode:'rail',railKind:'clothing',description:'服饰品牌的摄影与平面设计档案。',sections:[],photos:rackPhotos},
  saddle: {title:'马背摄影作品',mode:'dome',eyebrow:'PHOTOGRAPHIC FROM THE RANCH',headline:'在马背上，看世界。',
    cover:{src:'assets/portfolio/saddle/cover.webp',alt:'草原上骑马的黑白肖像'},
    photos:numberedPhotos('saddle', Array.from({length:44}, (_, i) => '马背摄影 ' + String(i + 1).padStart(2, '0')), {previews:true})},
  tabby: {title:'猫咪日记 · 巴日',mode:'circular',eyebrow:'SMALL PAWS, EVERYDAY STORIES',headline:'和巴日的日常。',description:'巴日的日常照片与合照。',photos:numberedPhotos('tabby', [
    '毯子里的巴日', '两只猫挨在一起', '巴日的眼睛', '百叶窗前的剪影', '靠在身旁', '巴日抬头',
    '张大嘴的巴日', '抱着巴日', '肩上的巴日', '窗前的两只猫', '巴日打哈欠', '巴日的拍立得',
    '百叶窗边的夕阳', '和巴日的户外合照', '床上的两只猫', '蜷成一团的巴日', '巴日九宫格', '窗边的合照'
  ], {previews:true})},
  orange: {title:'猫咪日记 · 没耳朵猫',mode:'circular',eyebrow:'SMALL PAWS, EVERYDAY STORIES',headline:'和没耳朵猫的日常。',description:'没耳朵猫的日常照片。',photos:numberedPhotos('orange', [
    '躺着举爪', '伸长前爪', '从下往上看', '低头的小橘猫', '坐在腿上', '凑近镜头',
    '望向一旁', '小时候的没耳朵猫', '橘色的爪子', '探头', '枕在手边', '趴在被子上', '没耳朵猫的拍立得'
  ], {previews:true})},
  sculpture: {title:sculptureTitle,mode:'circular-gallery',hideImageCaptions:true,eyebrow:'FORM, GRAIN & HANDS',description:'上木一 Kamiki Joe 的木雕作品。',photos:numberedPhotos('sculpture', [
    '单车人物 · 细节', '单车人物 · 正面', '单车人物 · 侧面', '戴帽人物 · 深色背景',
    '戴帽人物 · 白色上衣', '戴帽人物 · 10 号球衣', '帽上的鸟 · 侧面', '帽上的鸟 · 斜侧', '帽上的鸟 · 背面'
  ], {artist:'上木一 Kamiki Joe'})}
};
