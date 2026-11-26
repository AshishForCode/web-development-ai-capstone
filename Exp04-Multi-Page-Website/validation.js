export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?(?=(?:\D*\d){7,15}\D*$)[0-9][0-9\s().-]*$/;
export const MIN_MESSAGE_LENGTH = 20;

export function validateEmail(value) {
  return EMAIL_PATTERN.test(String(value ?? "").trim());
}

export function validateContact(values) {
  const errors = {};
  const name = String(values.name ?? "").trim();
  const email = String(values.email ?? "").trim();
  const phone = String(values.phone ?? "").trim();
  const subject = String(values.subject ?? "").trim();
  const message = String(values.message ?? "").trim();

  if (!name) errors.name = "Please enter your name.";
  if (!email) errors.email = "Please enter your email address.";
  else if (!validateEmail(email)) errors.email = "Please enter a valid email address.";
  if (phone && !PHONE_PATTERN.test(phone)) errors.phone = "Please enter a valid phone number.";
  if (!subject) errors.subject = "Please choose a subject.";
  if (!message) errors.message = "Please enter a message.";
  else if (message.length < MIN_MESSAGE_LENGTH) errors.message = `Please enter at least ${MIN_MESSAGE_LENGTH} characters.`;
  return errors;
}
