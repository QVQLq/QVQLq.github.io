// Keep records JSON-compatible so a CMS can supply the same shape later.
// Each item needs a stable id and title. Other fields are optional.
// Text uses { zh, en }; a missing translation falls back to the supplied one.
// sortDate is YYYY, YYYY-MM, or YYYY-MM-DD. For ranges, use the end date.
// dateLabel is the display text. Published records may supply venue and role.
const portfolioData = globalThis.qianaPublished?.portfolio ?? {
  "categories": {
    "capstone": {
      "en": "Undergraduate capstone",
      "zh": "本科毕业设计"
    },
    "competition": {
      "en": "Team competition project",
      "zh": "团队竞赛项目"
    },
    "coursework": {
      "en": "Undergraduate coursework",
      "zh": "本科课程项目"
    },
    "publication": {
      "zh": "论文发表",
      "en": "Publication"
    }
  },
  "items": [
    {
      "id": "medical-image-encryption",
      "category": "capstone",
      "title": {
        "en": "Multi-medical-image encryption with improved Arnold diffusion",
        "zh": "基于改进 Arnold 扩散的多医学图像加密算法研究"
      },
      "tags": [
        {
          "zh": "Python",
          "en": "Python"
        },
        {
          "zh": "图像处理",
          "en": "Image processing"
        },
        {
          "zh": "数据可视化",
          "en": "Data visualization"
        }
      ],
      "sortDate": "2026-05",
      "dateLabel": {
        "zh": "2025.12–2026.05",
        "en": "Dec 2025–May 2026"
      },
      "summary": {
        "zh": "调研医学图像隐私保护方法。",
        "en": "Reviewed medical image privacy methods."
      },
      "contribution": {
        "en": "Using existing encryption and decryption code, built an AI-assisted evaluation platform for image processing, parameter settings, automated evaluation, and results. Used Python to summarize and visualize entropy, pixel correlation, NPCR, and UACI.",
        "zh": "在已有加解密代码的基础上，借助生成式 AI 搭建测评平台，支持图像处理、参数设置、自动测评和结果展示。用 Python 汇总并可视化信息熵、像素相关性、NPCR 和 UACI 等指标。"
      },
      "result": {
        "en": "Capstone grade: 90, rated Excellent.",
        "zh": "毕业设计总评 90 分，获评优秀。"
      }
    },
    {
      "id": "smart-eldercare",
      "category": "competition",
      "title": {
        "en": "Huizhu Yinling smart eldercare system",
        "zh": "“慧助银龄”智能养老陪护系统"
      },
      "tags": [
        {
          "zh": "文档编写",
          "en": "Documentation"
        },
        {
          "zh": "图表绘制",
          "en": "Diagramming"
        }
      ],
      "sortDate": "2025-07",
      "dateLabel": {
        "zh": "2025.07",
        "en": "Jul 2025"
      },
      "contribution": {
        "en": "In a six-person cross-university team, organized project materials and prepared documentation, diagrams, and presentation slides for fall detection, voice interaction, and smart-home control scenarios.",
        "zh": "在六人跨校团队中负责资料整理、文档编写、图表绘制和汇报材料，呈现跌倒检测、语音交互与智能家居控制的应用方案。"
      },
      "result": {
        "en": "Second prize, South China region, Network Technology Challenge of the China Collegiate Computing Contest.",
        "zh": "中国高校计算机大赛网络技术挑战赛华南赛区二等奖。"
      }
    },
    {
      "id": "shopping-system",
      "category": "coursework",
      "title": {
        "en": "Requirements analysis and design for a shopping system",
        "zh": "购物系统需求分析与设计"
      },
      "tags": [
        {
          "zh": "需求分析",
          "en": "Requirements analysis"
        },
        {
          "zh": "流程图",
          "en": "Flowcharts"
        },
        {
          "zh": "ER 图",
          "en": "ER diagrams"
        }
      ],
      "contribution": {
        "en": "Contributed to requirements and workflow analysis, produced flowcharts, entity–relationship and architecture diagrams, and prepared the project report.",
        "zh": "参与需求梳理、功能分析和业务流程设计，绘制流程图、ER 图及系统架构图，并完成相关项目报告。"
      }
    },
    {
      "id": "dppad-ie",
      "category": "publication",
      "sortDate": "2025",
      "dateLabel": {
        "zh": "2025",
        "en": "2025"
      },
      "title": {
        "en": "DPPAD-IE: Dynamic Polyhedra Permutating and Arnold Diffusing Medical Image Encryption Using 2D Cross Gaussian Hyperchaotic Map."
      },
      "venue": {
        "en": "IEEE Transactions on Consumer Electronics"
      },
      "role": {
        "zh": "第二作者",
        "en": "Second author"
      },
      "links": [
        {
          "url": "https://doi.org/10.1109/TCE.2025.3547429",
          "label": {
            "en": "DOI 10.1109/TCE.2025.3547429"
          }
        }
      ]
    }
  ]
};
