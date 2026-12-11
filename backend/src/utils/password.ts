import bcrypt from "bcrypt";

const SALT_ROUNDS = 12;

// Hash the plain-text password before storing it in the database
export const hashPassword = async (
  password: string
): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

// Compare the entered password with the stored password hash
export const comparePassword = async (
  password: string,
  hash: string
): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};