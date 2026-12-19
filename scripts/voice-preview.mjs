import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import WebSocket from "ws";

const key = process.env.DASHSCOPE_API_KEY?.trim();
const workspace = process.env.DASHSCOPE_WORKSPACE_ID?.trim();
const output = "outputs/voice-preview/loongannie_v3";

function synthesize(text, rate) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(
      `wss://${workspace}.cn-beijing.maas.aliyuncs.com/api-ws/v1/inference`,
      { headers: { Authorization: `Bearer ${key}` } },
    );
    const task_id = randomUUID();
    const chunks = [];
    const timer = setTimeout(() => {
      reject(new Error("等待合成超时"));
      ws.terminate();
    }, 60000);
    const send = (action, payload) =>
      ws.send(
        JSON.stringify({
          header: { action, task_id, streaming: "duplex" },
          payload,
        }),
      );

    ws.on("open", () =>
      send("run-task", {
        task_group: "audio",
        task: "tts",
        function: "SpeechSynthesizer",
        model: "cosyvoice-v3-flash",
        parameters: {
          text_type: "PlainText",
          voice: "loongannie_v3",
          format: "mp3",
          sample_rate: 24000,
          rate,
        },
        input: {},
      }),
    );
    ws.on("message", (data, binary) => {
      if (binary) return chunks.push(data);
      const { header } = JSON.parse(data.toString());
      if (header.event === "task-started") {
        send("continue-task", { input: { text } });
        send("finish-task", { input: {} });
      } else if (header.event === "task-finished") {
        resolve(Buffer.concat(chunks));
        ws.close();
      } else if (header.event === "task-failed") {
        reject(new Error(`百炼合成失败 ${header.error_code}，任务 ${task_id}`));
        ws.close();
      }
    });
    ws.on("error", reject);
    ws.on("close", () => {
      clearTimeout(timer);
      reject(new Error("连接在合成完成前关闭"));
    });
  });
}

async function main() {
  if (!key || !workspace)
    throw new Error(
      "请在 .env.local 填写 DASHSCOPE_API_KEY 和 DASHSCOPE_WORKSPACE_ID",
    );
  if (!/^[a-z0-9-]+$/i.test(workspace))
    throw new Error("请填写业务空间 ID，不要填写网址");
  execFileSync("ffprobe", ["-version"]);
  mkdirSync(output, { recursive: true });
  for (const word of ["on", "cat", "apple", "banana", "under"]) {
    for (const rate of [0.8, 0.9, 1]) {
      const path = join(output, `${word}-${rate.toFixed(1)}.mp3`);
      if (existsSync(path)) continue;
      console.log("生成", path);
      const audio = await synthesize(word, rate);
      const codec = execFileSync(
        "ffprobe",
        [
          "-v",
          "error",
          "-select_streams",
          "a:0",
          "-show_entries",
          "stream=codec_name",
          "-of",
          "csv=p=0",
          "pipe:0",
        ],
        { input: audio, encoding: "utf8" },
      ).trim();
      if (codec !== "mp3") throw new Error("未收到有效 MP3");
      writeFileSync(path, audio, { flag: "wx" });
    }
  }
  console.log("试听目录", output);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
