/* Place your photographs under assets/portfolio/ and add their paths here.
   Example shape only (not a fabricated work):
   {src:'assets/portfolio/your-file.jpg',title:'Your title',alt:'Image description',year:'2026'}
   No build or server-side service is required. */
window.UNDES_PORTFOLIO = {
  computer: { title:'电商页面设计作品集', empty:'这里将放入电商页面设计、项目说明与完整案例。', photos:[] },
  shelf: { title:'日常与收藏', photos:[] },
  alcohol: {title:'酒类海报作品集',mode:'flex',description:'关于酒、聚会与日常的平面记录。翻过一张，看看下一张。',slotLabel:'酒类海报待上传',empty:'这里将放入你设计的酒类海报，尚未添加原始作品。',photos:[]},
  camera: { title:'摄影作品集 · 胶片与中画幅',mode:'gallery',eyebrow:'A WALK THROUGH PHOTOGRAPHS',headline:'光经过的地方。',empty:'这里将放入你的真实摄影作品。', photos:[] },
  largeCamera: {title:'大画幅摄影作品集',mode:'viewfinder',eyebrow:'THROUGH THE GROUND GLASS',headline:'留一点时间给光。',empty:'这里将放入你的大画幅摄影原作。',photos:[]},
  resume: { title:'个人档案与简历',mode:'profile',eyebrow:'THE PERSON BEHIND UNDES',headline:'关于我，也关于日常。',empty:'尚未提供简历文件。添加 PDF 或简历内容后，这里即可查看。', documentUrl:'', sections:[], photos:[{src:'assets/portfolio/portrait-cutout.png',title:'个人照片',cutout:true,alt:'用户提供的全身透明人像：戴眼镜，穿深色西装和运动鞋',description:'你提供的全身人像。个人简介、履历与项目说明尚待补充。'}] },
  rack: { title:'無南 WUVNEN · 工作经验',mode:'rail',eyebrow:'WUVNEN / WORK ARCHIVE',headline:'穿在身上的日常。',empty:'这里将放入你在無南 WUVNEN 的工作经历与相关项目。尚未添加任职时间或职责内容。', sections:[], photos:[] },
  saddle: { title:'马背摄影作品',mode:'dome',eyebrow:'PHOTOGRAPHS FROM THE SADDLE',headline:'在马背上，看世界。',empty:'这里将放入从马背上记录的真实照片。', photos:[] },
  tabby: { title:'猫咪日记 · 巴日',mode:'circular',eyebrow:'SMALL PAWS, EVERYDAY STORIES',headline:'和巴日的日常。',slotLabel:'巴日的照片待上传', empty:'这里将放入你和巴日的合照与相处片段。', photos:[] },
  orange: { title:'猫咪日记 · 大胖橘',mode:'circular',eyebrow:'SMALL PAWS, EVERYDAY STORIES',headline:'和大胖橘的日常。',slotLabel:'大胖橘的照片待上传', empty:'这里将放入你和橘猫的合照与相处片段。', photos:[] },
  sculpture: { title:'木雕作品集',mode:'circular-gallery',eyebrow:'FORM, GRAIN & HANDS',headline:'木头里的形状。',empty:'木雕原作和创作过程照片待上传。',slotLabel:'木雕作品待上传',photos:[] }
};
