var express = require("express");
const {
  taskEvaluation,
  generateDataSet,
  testDb,
} = require("../services/task-evaluation");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const { addData, getData, getAllAgentTraces } = require("../db");
const { OllamaModel } = require("../llm-models/ollama-model");
var router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.post("/", async function (req, res) {
  const data = req.body;
  const result = await taskEvaluation(data);
  res.status(200).json({
    data: result,
  });
});

router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const pdfBuffer = req.file.buffer;
    const data = await pdfParse(pdfBuffer);

    const words = data.text.split(/\s+/).filter((w) => w.trim() !== "");
    const chunks = [];

    for (let i = 0; i < words.length; i += 1000) {
      const chunk = words.slice(i, i + 1000).join(" ");
      chunks.push(chunk);
    }

    let finalDataSet = [];

    for (let i = 0; i < chunks.length; i++) {
      const pageText = chunks[i].trim();
      const pageData = await generateDataSet(pageText);

      let pageJson = [];
      if (Array.isArray(pageData)) {
        pageJson = pageData;
      } else if (typeof pageData === "object") {
        pageJson = [pageData];
      }

      finalDataSet = finalDataSet.concat(pageJson);
    }

    return res.status(200).json({
      message: "PDF processed successfully",
      generatedDataSet: finalDataSet,
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
});

router.get("/testdb", async function (req, res) {
  const result = await testDb();
  res.status(200).json({
    data: result,
  });
});

router.post("/add-data", async function (req, res) {
  const data = req.body;
  const result = await addData(data);
  res.status(200).json({
    data: result,
  });
});

router.get("/get-data/:uid", async function (req, res) {
  const uid = req.params.uid;
  const result = await getData(uid);

  const prompt = `
You are an Agent Evaluator. Your task is to evaluate the behavior and performance of agents based on their execution traces. 
The input is a JSON object containing all agents, their steps, and the workflow they participated in. Each step contains the type of action (TOOL, MEMORY_READ, MEMORY_WRITE, LLM, AGENT), inputs, outputs, latency, timestamps, and other relevant information.

Your goal is to provide a **structured JSON evaluation** for each agent. Evaluate each agent on the following metrics:

1. correctness: Did the agent produce the correct output at each step? (0 = incorrect, 1 = correct)
2. efficiency: Was the agent fast and efficient? (Score 0-1, higher is better; consider latency)
3. tool_usage: Was the tool used correctly for its intended purpose? (0 = incorrect, 1 = correct)
4. memory_handling: Was memory read and written correctly? (0 = incorrect, 1 = correct)
5. reasoning_quality: How logically coherent and consistent was the agent's reasoning? (0-1)
6. overall: An overall evaluation score considering all above metrics (0-1)

**Instructions:**
- Use ids of any type from the data itself.
- Evaluate **each agent separately**.
- Score each metric strictly between 0 and 1.
- Do not include any text explanation outside the JSON.
- Return the output in this exact format:


**Here is the trace input:** ${JSON.stringify(result.data)}

**Example JSON OUTPUT FORMATE**
{
  "workflow_id": "<workflow_id>",
  "evaluations": [
    {
      "agent_id": "<agent_id>",
      "metrics": {
        "correctness": <0-1>,
        "efficiency": <0-1>,
        "tool_usage": <0-1>,
        "memory_handling": <0-1>,
        "reasoning_quality": <0-1>,
        "overall": <0-1>
      },
      "comments": "<optional short comment on agent behavior>"
    },
    ...
  ]
}
`;

const model = new OllamaModel()
const llmOutput = await model.generate(prompt)

  res.status(200).json({
    llmOutput
  });
});

router.get('/get-all-traces', async function(req, res) {
  const result = await getAllAgentTraces()
  res.status(200).json({
    data: result
  })
})
module.exports = router;
