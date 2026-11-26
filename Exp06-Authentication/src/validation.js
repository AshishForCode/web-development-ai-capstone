const allowedFields = new Set(["name", "email", "password"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validationError(fields) {
  const error = new Error("Please correct the highlighted fields.");
  error.status = 400;
  error.fields = fields;
  return error;
}

function validateCredentials(body, registering) {
  const fields = {};
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw validationError({ form: "Request body must be an object." });
  }

  for (const field of Object.keys(body)) {
    if (!allowedFields.has(field)) fields[field] = "This field is not supported.";
  }

  if (registering) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      fields.name = "Enter your name.";
    } else if (body.name.trim().length > 60) {
      fields.name = "Name must be 60 characters or fewer.";
    }
  }

  if (typeof body.email !== "string" || !body.email.trim()) {
    fields.email = "Enter your email address.";
  } else if (!emailPattern.test(body.email.trim())) {
    fields.email = "Enter a valid email address.";
  }

  if (typeof body.password !== "string" || !body.password) {
    fields.password = "Enter your password.";
  } else if (registering && body.password.length < 8) {
    fields.password = "Password must be at least 8 characters.";
  } else if (Buffer.byteLength(body.password, "utf8") > 72) {
    fields.password = "Password must be no more than 72 bytes.";
  }

  if (Object.keys(fields).length) throw validationError(fields);
}

module.exports = { validateCredentials };
