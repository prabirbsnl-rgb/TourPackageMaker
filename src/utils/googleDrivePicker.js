



import { requestGoogleDriveAccessToken } from "./googleDriveAuth";

let pickerApiPromise = null;

function loadGooglePickerApi() {
  if (window.google?.picker) {
    return Promise.resolve();
  }

  if (pickerApiPromise) {
    return pickerApiPromise;
  }

  pickerApiPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");

    script.src = "https://apis.google.com/js/api.js";
    script.async = true;

    script.onload = () => {
      window.gapi.load("picker", {
        callback: resolve,
        onerror: () => {
          pickerApiPromise = null;
          reject(new Error("Unable to load Google Picker."));
        },
      });
    };

    script.onerror = () => {
      pickerApiPromise = null;
      reject(new Error("Unable to load Google Picker API."));
    };

    document.head.appendChild(script);
  });

  return pickerApiPromise;
}

export async function selectGoogleDriveFolder() {
  const apiKey = import.meta.env.VITE_GOOGLE_PICKER_API_KEY;
  const appId = import.meta.env.VITE_GOOGLE_PROJECT_NUMBER;

  if (!apiKey) {
    throw new Error("Google Picker API key is missing.");
  }

  if (!appId) {
    throw new Error("Google Cloud Project Number is missing.");
  }

  const accessToken = await requestGoogleDriveAccessToken();

  await loadGooglePickerApi();

  return new Promise((resolve, reject) => {
    try {
      const folderView = new window.google.picker.DocsView(
        window.google.picker.ViewId.FOLDERS
      );

      folderView
        .setIncludeFolders(true)
        .setSelectFolderEnabled(true);

      const picker = new window.google.picker.PickerBuilder()
        .setAppId(appId)
        .setDeveloperKey(apiKey)
        .setOAuthToken(accessToken)
        .setTitle("Select Orbitz Holidays Photo Folder")
        .addView(folderView)
        .setMaxItems(1)
        .setCallback((data) => {
          const action = data.action;

          if (action === window.google.picker.Action.PICKED) {
            const folder = data.docs?.[0];

            if (!folder?.id) {
              reject(new Error("No folder was selected."));
              return;
            }

            resolve({
              id: folder.id,
              name: folder.name,
              mimeType: folder.mimeType,
            });

            return;
          }

          if (action === window.google.picker.Action.CANCEL) {
            resolve(null);
          }
        })
        .build();

      picker.setVisible(true);
    } catch (error) {
      reject(error);
    }
  });
}
