/**
 * Privacy policy and terms of use shown in the app (Settings > Privacy and terms).
 *
 * BEFORE PUBLISHING: replace every [PLACEHOLDER] with real details, have a lawyer
 * check both texts for your country, and put the same text on a public web page:
 * Google Play and the App Store both ask for a public privacy policy URL.
 */

export const LEGAL_UPDATED = "21 December 2026";

export const PRIVACY_POLICY: { heading: string; body: string }[] = [
  {
    heading: "Who is responsible",
    body: "Questwell is provided by [YOUR NAME OR COMPANY], [POSTAL ADDRESS]. Contact: [CONTACT EMAIL].",
  },
  {
    heading: "Data that stays on your phone",
    body: "Your challenges, tasks, notes (including photos you attach), goals, progress, avatar and profile details are saved on your device. If you choose to save an account backup, a copy of your tasks, note text, goals, challenges, progress, avatar and profile details (including name, height, weight and age if entered) is sent to our server. Photos and device reminders are excluded. Backups are manual and do not automatically sync devices.",
  },
  {
    heading: "Challenge suggestions",
    body: "When you create challenges, the app sends your chosen focus areas, styles, any optional note you type and the titles of challenges you wrote to our server. Our server passes this text to OpenAI to write suggestions. Your name and account details are not sent. OpenAI processes the text on our behalf and, under its API terms, does not use it to train models.",
  },
  {
    heading: "Friends account (optional)",
    body: "If you create an account to use Friends, we store your email address, display name, a securely hashed password, your class, level and XP, your friend connections and the items you share with friends. We use your email only to sign you in, to send a welcome message and to reset your password.",
  },
  {
    heading: "Legal basis",
    body: "We process account data to provide the service you asked for (Art. 6(1)(b) GDPR). We send challenge text to our AI provider for the same reason.",
  },
  {
    heading: "How long we keep data",
    body: "Account data, including your latest account backup if you saved one, is kept until you delete your account. Saving a new backup replaces the previous account backup. A local safety copy created before restoring stays on the device until you undo the restore, replace it with a later restore, or remove the app. Password reset links expire after one hour.",
  },
  {
    heading: "Deleting your data",
    body: "Delete your account at any time in Friends > Account > Delete account. This removes your account, friend connections, shared items and account backup from our server immediately. Uninstalling the app removes the data stored on your phone.",
  },
  {
    heading: "Service providers",
    body: "Server hosting: [HOSTING PROVIDER AND REGION]. AI suggestions: OpenAI. Email: [EMAIL PROVIDER]. We do not sell your data, show ads or use tracking or analytics tools.",
  },
  {
    heading: "Your rights",
    body: "You can ask for access to, correction of, deletion of or a copy of your data, and object to its processing, by writing to [CONTACT EMAIL]. You can also complain to your data protection authority.",
  },
  {
    heading: "Children",
    body: "Questwell is not intended for children under 16.",
  },
];

export const TERMS_OF_USE: { heading: string; body: string }[] = [
  {
    heading: "The service",
    body: "Questwell helps you build habits with daily challenges, tasks, notes and goals. Suggestions are general self-improvement ideas, not medical, fitness or psychological advice. Choose challenges that are safe for you.",
  },
  {
    heading: "Your account",
    body: "Keep your password private. You are responsible for what you share with friends. Do not use Questwell to harass others or share unlawful content. We may suspend accounts that do.",
  },
  {
    heading: "Availability",
    body: "We work to keep Questwell running but cannot promise it will always be available or error-free. Features may change.",
  },
  {
    heading: "Liability",
    body: "Questwell is provided as is. To the extent the law allows, we are not liable for indirect damages or lost data. Nothing here limits liability that cannot be limited by law.",
  },
  {
    heading: "Contact",
    body: "[YOUR NAME OR COMPANY], [POSTAL ADDRESS], [CONTACT EMAIL].",
  },
];
