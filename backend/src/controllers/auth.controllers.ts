import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/app-error.js";
import type { OtpAuthService } from "../services/otp-auth.service.js";
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, otpChallengeSchema, challengeIdSchema } from "../validators/auth.validators.js";

export class AuthController {
  constructor(private readonly otpAuthService: OtpAuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.otpAuthService.register(registerSchema.parse(req.body));
      res.status(201).json({ success: true, message: "Verification code sent", data });
    } catch (error) { next(error); }
  };

  verifyRegistration = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { challengeId, otp } = otpChallengeSchema.parse(req.body);
      const data = await this.otpAuthService.verifyRegistration(challengeId, otp);
      res.status(200).json({ success: true, message: "Email verified", data });
    } catch (error) { next(error); }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.otpAuthService.login(loginSchema.parse(req.body));
      res.status(200).json({ success: true, message: "Verification code sent", data });
    } catch (error) { next(error); }
  };

  verifyLogin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { challengeId, otp } = otpChallengeSchema.parse(req.body);
      const data = await this.otpAuthService.verifyLogin(challengeId, otp);
      res.status(200).json({ success: true, message: "Login successful", data });
    } catch (error) { next(error); }
  };

  resendOtp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { challengeId } = challengeIdSchema.parse(req.body);
      const data = await this.otpAuthService.resend(challengeId);
      res.status(200).json({ success: true, message: "Verification code sent", data });
    } catch (error) { next(error); }
  };

  forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email } = forgotPasswordSchema.parse(req.body);
      const data = await this.otpAuthService.requestPasswordReset(email);
      res.status(200).json({ success: true, message: "If an account exists, a verification code has been sent.", data });
    } catch (error) { next(error); }
  };

  verifyPasswordReset = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { challengeId, otp } = otpChallengeSchema.parse(req.body);
      const data = await this.otpAuthService.verifyPasswordReset(challengeId, otp);
      res.status(200).json({ success: true, data });
    } catch (error) { next(error); }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { token, password } = resetPasswordSchema.parse(req.body);
      await this.otpAuthService.resetPassword(token, password);
      res.status(200).json({ success: true, message: "Password reset successfully. Please sign in with your new password." });
    } catch (error) { next(error); }
  };

  me = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication required"
      );
    }

    const user = await this.otpAuthService.getCurrentUser(
      req.user.userId
    );

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
}
