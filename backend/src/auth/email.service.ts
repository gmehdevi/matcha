import { Injectable } from "@nestjs/common";
import * as nodemailer from "nodemailer";

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_EMAIL,
        pass: process.env.GOOGLE_APP_PASSWORD,
      },
    });
    console.log("USING EMAIL CREDS", process.env.GMAIL_EMAIL);
    console.log("GOOGLE APP PASSWORD", process.env.GOOGLE_APP_PASSWORD);
    console.log("APP URL", process.env.APP_URL);
  }

  // Throw on error
  async sendVerificationEmail(email: string, code: string) {
    const verificationLink = `${process.env.APP_URL}/verify?code=${code}`;

    const mailOptions = {
      from: process.env.GMAIL_EMAIL,
      to: email,
      subject: "Email Verification",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Email Verification</h2>
          <p>Thank you for signing up! Please click the button below to verify your email address:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationLink}" 
               style="background-color: #007bff; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Verify Email
            </a>
          </div>
          
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${verificationLink}</p>
          
          <p style="color: #666; font-size: 14px; margin-top: 30px;">
            If you didn't request this verification, please ignore this email.
          </p>
        </div>
      `,
      text: `
        Email Verification
        
        Thank you for signing up! Please visit the following link to verify your email address:
        ${verificationLink}
        
        If you didn't request this verification, please ignore this email.
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Verification email sent to ${email}`);
    } catch (error) {
      console.error("Error sending verification email:", error);
      throw new Error("Failed to send verification email");
    }
  }

  async testConnection() {
    console.log("USING EMAIL CREDS", process.env.GMAIL_EMAIL);
    console.log("USING EMAIL CREDS", process.env.GOOGLE_APP_PASSWORD);
    try {
      await this.transporter.verify();
      console.log("SMTP connection is ready");
      return true;
    } catch (error) {
      console.error("SMTP connection error:", error);
      return false;
    }
  }

  async sendPasswordResetEmail(email: string, code: string) {
    const verificationLink = `${process.env.APP_URL}/reset_password?code=${code}`;

    const mailOptions = {
      from: process.env.GMAIL_EMAIL,
      to: email,
      subject: "Password reset",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Password reset</h2>
          <p>To reset your password, please click the button:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationLink}" 
               style="background-color: #007bff; color: white; padding: 12px 30px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Reset Password
            </a>
          </div>
          
          <p>Or copy and paste this link into your browser:</p>
          <p style="word-break: break-all; color: #666;">${verificationLink}</p>
          
          <p style="color: #666; font-size: 14px; margin-top: 30px;">
            If you didn't request this reset, please ignore this email.
          </p>
        </div>
      `,
      text: `
        Password reset
        
        To reset your password, please visit the following link:
        ${verificationLink}
        
        If you didn't request this reset, please ignore this email.
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Password reset email sent to ${email}`);
    } catch (error) {
      console.error("Error sending verification email:", error);
      throw new Error("Failed to send verification email");
    }
  }
}
