// This file is served publicly. Only add reviewed, published, public notes.
// Use unique URL-safe ids, a leaf categoryId, and ISO dates (YYYY-MM-DD).
// Note fields: id, categoryId, title, markdown, visibility: "public", status: "published".
// Optional: summary, tags, createdAt, updatedAt.
// Titles, summaries, tags and Markdown are in Chinese. Category labels are bilingual.
const learningData = globalThis.qianaPublished?.learning ?? {
  categories: [
    { id: "python", zh: "Python", en: "Python" },
    { id: "python-basics", parentId: "python", zh: "语法与基础", en: "Syntax and basics" },
    { id: "python-data", parentId: "python", zh: "数据处理", en: "Data processing" },
    { id: "sql", zh: "SQL", en: "SQL" },
    { id: "sql-queries", parentId: "sql", zh: "查询基础", en: "Query basics" },
    { id: "sql-analysis", parentId: "sql", zh: "聚合与窗口函数", en: "Aggregation and window functions" },
    { id: "data-analysis", zh: "数据分析", en: "Data Analysis" },
    { id: "analysis-methods", parentId: "data-analysis", zh: "分析方法", en: "Analysis methods" },
    { id: "analysis-visualization", parentId: "data-analysis", zh: "数据可视化", en: "Data visualization" },
  ],
  notes: [],
};
