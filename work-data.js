// Public records only. Fields are JSON-compatible for a future CMS.
// Each record needs a stable id and title. Other fields are optional.
// sortDate supports YYYY, YYYY-MM, or YYYY-MM-DD; period is the displayed wording.
const workRecords = globalThis.qianaPublished?.work ?? [
  {
    "id": "image-data-collaboration",
    "sortDate": "2024",
    "period": {
      "zh": "2024 年暑期 · 远程",
      "en": "Summer 2024 · Remote"
    },
    "title": {
      "zh": "科研协作 · 图像数据处理",
      "en": "Research collaboration · Image data processing"
    },
    "context": {
      "zh": "澳门大学 IPPR Lab 与广东工业大学相关合作项目",
      "en": "Project involving the University of Macau IPPR Lab and Guangdong University of Technology"
    },
    "contributions": [
      {
        "zh": "参与医学图像和无人机图像数据集建设，完成数千张图像的分类、分割及目标边界框标注。",
        "en": "Contributed to medical and drone imagery datasets by classifying, segmenting, and drawing bounding boxes across several thousand images."
      },
      {
        "zh": "为医学骨龄识别任务筛选和分类图像，并遮挡非关键区域。",
        "en": "Screened and classified images and masked nonessential regions for a bone age recognition task."
      },
      {
        "zh": "借助生成式 AI 编写和调试 Python 脚本，批量重命名、转换格式、分类整理并统计图像数量。",
        "en": "Used generative AI to help write and debug Python scripts for batch renaming, format conversion, sorting, and image counts."
      }
    ]
  }
];
