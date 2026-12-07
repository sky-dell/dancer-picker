const clientId = "724003115225-e1km9b15qhvvi9ea9n6kuhcskeilqppp.apps.googleusercontent.com";
const projectNumber = "724003115225";
const scope = "https://www.googleapis.com/auth/drive.file";
const folderMimeType = "application/vnd.google-apps.folder";

const form = document.querySelector("#picker-form");
const button = document.querySelector("#open-picker");
const status = document.querySelector("#status");

function loadScript(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

function loadPickerApi() {
  return new Promise((resolve, reject) => {
    gapi.load("picker", { callback: resolve, onerror: reject, timeout: 15000, ontimeout: reject });
  });
}

function showPicker(accessToken, apiKey, expectedId) {
  const view = new google.picker.DocsView(google.picker.ViewId.FOLDERS)
    .setIncludeFolders(true)
    .setSelectFolderEnabled(true)
    .setMimeTypes(folderMimeType)
    .setMode(google.picker.DocsViewMode.LIST);

  new google.picker.PickerBuilder()
    .addView(view)
    .setAppId(projectNumber)
    .setDeveloperKey(apiKey)
    .setOAuthToken(accessToken)
    .setOrigin(window.location.origin)
    .setTitle("选择「舞者」文件夹")
    .setCallback(result => {
      if (result.action === google.picker.Action.CANCEL) {
        status.textContent = "已取消选择。";
        button.disabled = false;
      }
      if (result.action === google.picker.Action.PICKED) {
        status.textContent = result.docs?.[0]?.id === expectedId
          ? "已选中目标文件夹。请返回 Oscar 复测该目录的访问权限。"
          : "所选文件夹与目标 ID 不一致。请检查后重新选择。";
        button.disabled = false;
      }
    })
    .build()
    .setVisible(true);
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const apiKey = document.querySelector("#api-key").value.trim();
  const expectedId = document.querySelector("#folder-id").value.trim();
  if (!apiKey || !expectedId) {
    status.textContent = "请填写 Picker API 密钥和舞者文件夹 ID。";
    return;
  }

  const showError = () => {
    status.textContent = "授权或选择器启动失败。请检查 Google 账号、OAuth 来源和 API 密钥后重试。";
    button.disabled = false;
  };

  button.disabled = true;
  status.textContent = "等待 Google 授权…";
  try {
    google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope,
      include_granted_scopes: false,
      callback: response => {
        if (response.error || response.scope?.trim() !== scope || !response.access_token) {
          showError();
          return;
        }
        try {
          status.textContent = "请在 Google Picker 中选中「舞者」。";
          showPicker(response.access_token, apiKey, expectedId);
        } catch {
          showError();
        }
      },
      error_callback: showError,
    }).requestAccessToken({ prompt: "select_account" });
  } catch {
    showError();
  }
});

Promise.all([
  loadScript("https://accounts.google.com/gsi/client"),
  loadScript("https://apis.google.com/js/api.js").then(loadPickerApi),
]).then(() => {
  button.disabled = false;
  status.textContent = "请选择目标文件夹。";
}).catch(() => {
  status.textContent = "Google 选择器加载失败，请检查网络后刷新。";
});
