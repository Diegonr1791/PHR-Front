/**
 * Carga de Google Identity Services (GIS), el script oficial que dibuja el botón de Google
 * y entrega el ID token que valida el backend. Se carga solo en las pantallas que lo usan.
 */

const SCRIPT_URL = "https://accounts.google.com/gsi/client";

type CredentialResponse = { credential?: string };

type ButtonOptions = {
  type?: "standard";
  theme?: "outline";
  size?: "large";
  text?: "continue_with" | "signup_with";
  shape?: "rectangular";
  logo_alignment?: "center";
  width?: number;
  locale?: string;
};

export type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (response: CredentialResponse) => void;
        ux_mode?: "popup";
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
      }) => void;
      renderButton: (parent: HTMLElement, options: ButtonOptions) => void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

let loading: Promise<GoogleIdentity> | null = null;

export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);

  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.google ? resolve(window.google) : reject(new Error("gis")));
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("gis"));
    };
    document.head.appendChild(script);
  });
  return loading;
}
