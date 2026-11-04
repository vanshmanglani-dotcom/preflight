import { CONTACT_EMAIL, LEGAL_UPDATED } from "@/lib/site";

export const metadata = { title: "Privacy Policy · Preflight" };

export default function PrivacyPage() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="meta">Last updated {LEGAL_UPDATED}</p>

      <p>Preflight (&quot;we&quot;, &quot;us&quot;) predicts how ad creatives will perform before they run. This policy explains what we collect, why, who helps us run the service, and the choices you have. If anything here is unclear, write to {mail}.</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your name, email, and company or team name. If you sign up with a password, we store only a salted hash of it, never the password itself.</li>
        <li><strong>Google sign-in:</strong> if you use &quot;Continue with Google&quot;, Google shares your name, email address, and a Google account ID with us. We ask only for basic profile and email access. We do not get your Google password, contacts, Drive, Gmail or any other Google data.</li>
        <li><strong>What you upload:</strong> the ad creatives (images and videos) you add to a test, the audience and goal you describe, and any real campaign results you enter or import (for example a Meta Ads CSV export).</li>
        <li><strong>What we generate:</strong> predictions, scores, simulated viewer reactions and other results for your tests.</li>
        <li><strong>Basic technical data:</strong> a session cookie that keeps you signed in, and standard server logs (such as IP address, browser type and time of request) kept by our hosting provider for security and debugging.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run the service: create your account, sign you in, analyse your creatives and show you results.</li>
        <li>To keep it secure: limit login attempts, prevent abuse and fix errors.</li>
        <li>To contact you about your account or important changes to the service.</li>
      </ul>
      <p>We do not sell your personal data, and we do not use it for advertising.</p>

      <h2>Who processes your data for us</h2>
      <p>We use a small number of service providers to run Preflight. They process data only to provide their service to us:</p>
      <ul>
        <li><strong>Vercel:</strong> hosts the website and stores uploaded creatives.</li>
        <li><strong>Neon:</strong> hosts our database (accounts, tests and results).</li>
        <li><strong>Google (Gemini API):</strong> your creatives and test details are sent to Google&apos;s Gemini models to produce predictions. Google&apos;s handling of this data is covered by the <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Gemini API terms</a>. Depending on the plan we use, Google may use this data to improve its products, so please don&apos;t upload creatives you aren&apos;t allowed to share with third parties.</li>
        <li><strong>Google (sign-in):</strong> handles &quot;Continue with Google&quot; authentication.</li>
      </ul>
      <p>These providers may store data outside your country, including in the United States and Singapore.</p>

      <h2>Google user data</h2>
      <p>Preflight&apos;s use of information received from Google APIs follows the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements. We use your Google name and email only to create and sign in to your Preflight account, and we do not share them with anyone except the providers listed above.</p>

      <h2>Cookies</h2>
      <p>We use one essential cookie to keep you signed in, and a short-lived cookie during Google sign-in to protect against forged requests. We don&apos;t use advertising or tracking cookies.</p>

      <h2>How long we keep it</h2>
      <p>We keep your account and tests until you delete them. Deleting a test removes its uploaded files and results. To delete your whole account and everything in it, email {mail} from the address on your account and we&apos;ll do it within 30 days. Server logs are kept by our hosting provider for a limited time.</p>

      <h2>Your choices and rights</h2>
      <p>You can ask us to access, correct, export or delete your personal data at any time by emailing {mail}. You can also remove Preflight&apos;s access to your Google account at <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer">myaccount.google.com/permissions</a>.</p>

      <h2>Security</h2>
      <p>We use encrypted connections (HTTPS), hashed passwords, and access controls so each workspace only sees its own data. No system is perfectly secure, so please use a strong, unique password.</p>

      <h2>Children</h2>
      <p>Preflight is a business tool and isn&apos;t meant for anyone under 18.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we&apos;ll update the date above, and for significant changes we&apos;ll let you know by email or in the app.</p>

      <h2>Contact</h2>
      <p>Questions or requests: {mail}</p>
    </>
  );
}
