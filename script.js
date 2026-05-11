const API_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions";
const MODEL_NAME = "qwen3.6-plus";

const apiKeyInput = document.getElementById("apiKey");
const userInput = document.getElementById("userInput");
const generateBtn = document.getElementById("generateBtn");
const clearBtn = document.getElementById("clearBtn");
const chatBox = document.getElementById("chatBox");
const loadingBox = document.getElementById("loadingBox");
const errorBox = document.getElementById("errorBox");

let isRequesting = false;

let messages = [
  {
    role: "system",
    content:
      "你是一个学习笔记整理助手。用户会输入课堂笔记或修改要求。请根据上下文帮助用户整理摘要、知识点、重点概念和复习问题。如果用户继续提出修改要求，请基于上一轮结果继续优化。回答要结构清晰，适合学生复习。"
  }
];

generateBtn.addEventListener("click", generateNote);
clearBtn.addEventListener("click", clearChat);

async function generateNote() {
  if (isRequesting) {
    return;
  }

  const apiKey = apiKeyInput.value.trim();
  const inputText = userInput.value.trim();

  hideError();

  if (!apiKey) {
    showError("请先输入阿里云百炼 API Key。");
    return;
  }

  if (!inputText) {
    showError("请输入课堂笔记或修改要求。");
    return;
  }

  appendMessage("user", inputText);

  messages.push({
    role: "user",
    content: inputText
  });

  userInput.value = "";
  setLoading(true);

  try {
    const reply = await callQwen(apiKey, messages);

    messages.push({
      role: "assistant",
      content: reply
    });

    appendMessage("assistant", reply);
  } catch (error) {
    console.error("请求出错：", error);

    messages.pop();

    showError(
      "请求失败：\n" +
      error.message +
      "\n\n如果接口返回成功但页面异常，请按 Ctrl + F5 强制刷新页面。"
    );
  } finally {
    setLoading(false);
  }
}

async function callQwen(apiKey, currentMessages) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: MODEL_NAME,
      messages: currentMessages,
      temperature: 0.6,
      max_tokens: 1000
    })
  });

  const responseText = await response.text();

  let data;

  try {
    data = JSON.parse(responseText);
  } catch (error) {
    throw new Error("接口返回内容不是 JSON 格式：\n" + responseText);
  }

  console.log("接口返回成功：", data);

  if (!response.ok) {
    const errorMessage =
      data.message ||
      data.error?.message ||
      data.code ||
      responseText ||
      "接口请求失败";

    throw new Error("状态码：" + response.status + "\n" + errorMessage);
  }

  if (
    !data.choices ||
    !data.choices[0] ||
    !data.choices[0].message ||
    !data.choices[0].message.content
  ) {
    throw new Error("模型返回格式异常，没有找到 AI 回复内容。");
  }

  return data.choices[0].message.content;
}

function appendMessage(role, content) {
  const emptyText = document.querySelector(".empty-text");

  if (emptyText) {
    emptyText.remove();
  }

  const div = document.createElement("div");

  if (role === "user") {
    div.className = "message user-message";
    div.textContent = "我：\n" + content;
  } else {
    div.className = "message ai-message";
    div.textContent = "AI：\n" + content;
  }

  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function clearChat() {
  messages = [
    {
      role: "system",
      content:
        "你是一个学习笔记整理助手。用户会输入课堂笔记或修改要求。请根据上下文帮助用户整理摘要、知识点、重点概念和复习问题。如果用户继续提出修改要求，请基于上一轮结果继续优化。回答要结构清晰，适合学生复习。"
    }
  ];

  chatBox.innerHTML = '<p class="empty-text">暂无回复，请先输入课堂笔记。</p>';
  userInput.value = "";
  hideError();
}

function setLoading(status) {
  isRequesting = status;

  if (status) {
    loadingBox.classList.remove("hidden");
    generateBtn.disabled = true;
    generateBtn.textContent = "生成中……";
  } else {
    loadingBox.classList.add("hidden");
    generateBtn.disabled = false;
    generateBtn.textContent = "生成整理结果";
  }
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function hideError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}