declare global {
  interface Window {
    grecaptcha?: {
      enterprise: {
        ready(callback: () => void): void;
        execute(siteKey: string, options: { action: string }): Promise<string>;
      };
    };
  }
}

const siteKey = "6LcL1bUtAAAAACC82XM5PssuxruhgYB9zFK_E2A0";

export async function executeRecaptcha(action: string) {
  if (!window.grecaptcha?.enterprise) {
    throw new Error("reCAPTCHA is still loading. Please try again.");
  }

  return new Promise<string>((resolve, reject) => {
    window.grecaptcha?.enterprise.ready(() => {
      window.grecaptcha?.enterprise
        .execute(siteKey, { action })
        .then(resolve)
        .catch(() => reject(new Error("reCAPTCHA verification failed. Please try again.")));
    });
  });
}