"use strict";

const byId = (id) => document.getElementById(id);
const form = byId("auth-form");
const email = byId("email");
const password = byId("password");
const visibility = byId("visibility");
const submit = byId("submit");
const switchMode = byId("switch-mode");
const logout = byId("logout");
const feedback = byId("feedback");
const nickname = byId("nickname");
const nicknameField = byId("nickname-field");
const nicknameHint = byId("nickname-hint");
const memberHeading = byId("member-heading");
const memberNicknameRow = byId("member-nickname-row");
const memberNickname = byId("member-nickname");
const NICKNAME_MAX = 32;
let registering = false;
let pending = false;
let revision = 0;

function message(value = "", success = false) {
  feedback.classList.toggle("success", success);
  feedback.textContent = value;
}

function showPassword(show) {
  const label = show ? "隐藏密码" : "显示密码";
  password.type = show ? "text" : "password";
  visibility.setAttribute("aria-label", label);
  visibility.setAttribute("aria-pressed", String(show));
  visibility.title = label;
}

function resetNicknameField() {
  nickname.value = "";
  nickname.removeAttribute("aria-invalid");
}

function setPending(value) {
  pending = value;
  for (const button of [submit, switchMode, visibility, logout]) {
    button.disabled = value;
  }
  email.readOnly = value;
  nickname.readOnly = value;
  password.readOnly = value;
  form.setAttribute("aria-busy", String(value));
  submit.textContent = registering ? (value ? "正在注册…" : "注册") : (value ? "正在登录…" : "登录");
  logout.textContent = value ? "请稍候…" : "退出登录";
}

function showForm(register, moveFocus = true) {
  registering = register;
  byId("guest").hidden = false;
  byId("member").hidden = true;
  byId("member-email").textContent = "";
  memberNickname.textContent = "";
  memberNicknameRow.hidden = true;
  memberHeading.textContent = "已登录";
  form.action = register ? "/api/register" : "/api/login";
  document.title = register ? "注册 · 门庭" : "登录 · 门庭";
  byId("form-heading").textContent = register ? "创建账户" : "欢迎回来";
  byId("intro").textContent = register ? "填写邮箱并设置密码，即可完成注册。" : "使用邮箱和密码登录你的账户。";
  byId("switch-prompt").textContent = register ? "已经有账户？" : "还没有账户？";
  switchMode.textContent = register ? "去登录" : "注册账户";
  submit.textContent = register ? "注册" : "登录";
  password.autocomplete = register ? "new-password" : "current-password";
  password.placeholder = register ? "设置密码" : "输入密码";
  password.value = "";
  byId("password-hint").hidden = !register;
  if (register) password.setAttribute("aria-describedby", "password-hint");
  else password.removeAttribute("aria-describedby");
  nicknameField.hidden = !register;
  nicknameHint.hidden = !register;
  nickname.autocomplete = "nickname";
  resetNicknameField();
  email.removeAttribute("aria-invalid");
  password.removeAttribute("aria-invalid");
  showPassword(false);
  message();
  if (moveFocus) byId("form-heading").focus();
}

function showMember(data, moveFocus) {
  if (typeof data?.user?.email !== "string" || !data.user.email) {
    throw new Error("未能读取账户信息，请刷新页面重试。");
  }
  form.reset();
  showPassword(false);
  const nic = typeof data.user.nickname === "string" ? data.user.nickname.trim() : "";
  memberNickname.textContent = nic;
  memberNicknameRow.hidden = !nic;
  memberHeading.textContent = nic ? `你好，${nic}` : "已登录";
  byId("member-email").textContent = data.user.email;
  byId("guest").hidden = true;
  byId("member").hidden = false;
  document.title = "我的账户 · 门庭";
  message();
  if (moveFocus) memberHeading.focus();
}

async function request(path, body, allowSignedOut = false) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const options = { credentials: "same-origin", cache: "no-store", signal: controller.signal };
    if (body !== undefined) {
      options.method = "POST";
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(body);
    }
    const response = await fetch(path, options);
    if (allowSignedOut && response.status === 401) return null;
    if (response.status === 204) return null;
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(typeof data?.error === "string" ? data.error : "请求未成功，请稍后重试。");
    }
    return data;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("连接超时，请稍后重试。");
    if (error instanceof TypeError) throw new Error("无法连接服务器，请检查网络后重试。");
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

function invalid(field, text) {
  field.setAttribute("aria-invalid", "true");
  message(text);
  field.focus();
}

form.addEventListener("input", (event) => {
  event.target.removeAttribute("aria-invalid");
  message();
});

switchMode.addEventListener("click", () => {
  revision++;
  showForm(!registering);
});
visibility.addEventListener("click", () => showPassword(password.type === "password"));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (pending) return;
  revision++;
  email.value = email.value.trim();
  if (!email.value || !email.validity.valid) return invalid(email, "请输入有效的邮箱地址。");
  if (!password.value) return invalid(password, "请输入密码。");
  if (registering) {
    const length = Array.from(password.value).length;
    if (length < 8 || length > 128) return invalid(password, "密码长度须为 8 至 128 个字符。");
    const chosen = nickname.value.trim();
    if (Array.from(chosen).length > NICKNAME_MAX) return invalid(nickname, "昵称最多 32 个字符。");
  }
  message();
  setPending(true);
  try {
    const body = registering
      ? { email: email.value, password: password.value, nickname: nickname.value.trim() }
      : { email: email.value, password: password.value };
    const data = await request(form.action, body);
    showMember(data, true);
  } catch (error) {
    message(error.message);
  } finally {
    setPending(false);
  }
});

logout.addEventListener("click", async () => {
  if (pending) return;
  revision++;
  setPending(true);
  message();
  try {
    await request("/api/logout", {}, true);
    form.reset();
    showForm(false);
    message("已退出登录。", true);
  } catch (error) {
    message(error.message);
  } finally {
    setPending(false);
  }
});

async function restore() {
  const started = revision;
  try {
    const data = await request("/api/me", undefined, true);
    if (data && started === revision) showMember(data, false);
  } catch (error) {
    if (started === revision) message(error.message);
  }
}

restore();
