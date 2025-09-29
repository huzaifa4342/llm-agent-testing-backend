import { GeminiModel } from "../llm-models/gemini-model.js";
import { OllamaEmbeddingModel } from "../llm-models/ollama-embedding-model.js";
import { OllamaModel } from "../llm-models/ollama-model.js";
import { cosineSimilarity } from "@langchain/core/utils/math";
import natural from "natural";
import pool from "../db.js";
// import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";

export async function taskEvaluation(inputData) {
  const { url, data, tasks, metrics } = inputData;
  // const loader = new PDFLoader(nike10kPdfPath);
  const model = new OllamaModel();

  const results = [];
  for (let i = 0; i < data.length; i++) {
    // const output = await getOutputFromExternalSystem(url, data[i].input);
    const prompt = `You are an AI agent. Give response of query ${data[i].input}`
    const output = await model.generate(prompt)
    console.log("MODEL RESPONSE:", output)
    const evaluationResult = await model.generate(
      generatePrompt(
        data[i].input,
        data[i]?.context,
        data[i]?.ground_truth,
        output,
        metrics
      )
    );
    results.push(evaluationResult);
  }
  return results;
}

export function generatePrompt(
  input,
  context = "",
  groundTruth = "",
  output,
  metrics = []
) {
  console.log("output:", output);
  return `
You are an AI evaluation system. Your task is to evaluate the model's response strictly based on the provided information.

Input: ${input}
Context: ${context || "No context provided"}
Ground Truth: ${groundTruth || "No ground truth provided"}
Output: ${JSON.stringify(output)}

You are required to evaluate the model response according to the following metrics:
${metrics.map((metric) => `- ${metric}`).join("\n")}

Instructions:
1. Assign each metric a score between 0 and 1 (0 = worst, 1 = best) based on the quality of the response.
2. Provide your evaluation ONLY as a JSON object with metric names as keys and scores as values.
3. Do NOT include any text, explanation, commentary, or formatting outside the JSON.
4. Ensure that the JSON is valid and parsable.

Example output format:
{
  "Accuracy": 0.8,
  "Relevance": 1,
  "Completeness": 0.6
}

Return your evaluation strictly in this format.
`;
}

export async function getOutputFromExternalSystem(url, input) {
  const model = new OllamaModel()
  // const model = new GeminiModel();
  console.log("INPUT:", input)
  const result = await model.generate(input);
  // const response = await fetch(url, {
  //   method: "POST",
  //   headers: { "Content-Type": "application/json" },
  //   body: JSON.stringify({
  //     query: input,
  //   }),
  // });

  // const result = await response.json();
  console.log("RESULT OF THE MODEL:::", result)
  return result;
}

export async function coherence(textCorpus) {
  const tokenizer = new natural.SentenceTokenizer();
  const embedingModel = new OllamaEmbeddingModel();
  const sentences = tokenizer.tokenize(textCorpus);
  const numberOfSentences = sentences.length;
  let aggregatedSimilarityScore = 0;

  for (let i = 0; i < numberOfSentences - 1; i++) {
    const embedding1 = await embedingModel.getEmbeddings(sentences[i]);
    const embedding2 = await embedingModel.getEmbeddings(sentences[i + 1]);
    const similarityScore = cosineSimilarity([embedding1], [embedding2]);
    aggregatedSimilarityScore += similarityScore[0][0];
  }
  return aggregatedSimilarityScore / (numberOfSentences - 1);
}

export async function generateDataSet(text) {
  const model = new OllamaModel();

  const prompt = `
You are an expert dataset generator. 
Your task is to generate a dataset from the text I provide. 

Each data point must have exactly these fields: 
- "input": a clear question based on the text
- "context": a short passage from the text providing context
- "ground_truth": the exact answer to the question

**Strict Rules:**
- Generate between 5 and 10 data points. Never fewer than 5.
- Always output ONLY a JSON array of objects.
- Do NOT wrap the array inside an object (no "data": [...] or anything similar).
- Do NOT add explanations, markdown, or text outside the JSON array.
- If the text is short, rephrase or split content so you still produce at least 5 items.

**Source Text:**
"""${text}"""

Example of the ONLY valid output:
[
  { 
    "input": "Here should be the generated question",
    "context": "Provide the context related to the question",
    "ground_truth": "Here should be the exact correct answer"
  }
]
`;

  const response = await model.generate(prompt);
  return response;
}

export async function testDb() {
  try {
    const result = await pool.query("SELECT * FROM new");
    return result.rows;
  } catch (err) {
    console.error("Database query error:", err);
    throw err;
  }
}


// const coherenceScore = await coherence("Climate change is caused by greenhouse gases. Ice cream is my favorite dessert. The moon has craters, and cars need gasoline. Melting ice caps are important, but computers also need memory to function.")
// console.log(coherenceScore)
