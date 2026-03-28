"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

type AuthFormProps = {
  onAuthSuccess?: () => void;
};

export default function AuthForm({ onAuthSuccess }: AuthFormProps) {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit() {
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!normalizedEmail || !trimmedPassword) {
      setErrorMessage("عبّي الإيميل والباسورد أولًا.");
      setSuccessMessage("");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      if (isLoginMode) {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password: trimmedPassword,
        });

        if (error) throw error;

        setSuccessMessage("تم تسجيل الدخول بنجاح.");
        onAuthSuccess?.();
      } else {
        const { error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password: trimmedPassword,
        });

        if (error) throw error;

        setSuccessMessage(
          "تم إنشاء الحساب. تحقق من الإيميل إذا كان تأكيد البريد مفعّل في Supabase."
        );
        onAuthSuccess?.();
      }

      setPassword("");
    } catch (error: unknown) {
      console.error(error);

      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("صار خطأ أثناء المصادقة.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-gray-800 bg-gray-900 p-4 mb-8">
      <h2 className="text-xl font-semibold mb-4">
        {isLoginMode ? "تسجيل الدخول" : "إنشاء حساب"}
      </h2>

      {errorMessage && (
        <div className="mb-4 rounded-xl border border-red-700 bg-red-950 p-4 text-red-200">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="mb-4 rounded-xl border border-green-700 bg-green-950 p-4 text-green-200">
          {successMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-xl bg-black border border-gray-700 p-3 text-white"
          placeholder="الإيميل"
          autoComplete="email"
        />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-xl bg-black border border-gray-700 p-3 text-white"
          placeholder="الباسورد"
          autoComplete={isLoginMode ? "current-password" : "new-password"}
        />

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="rounded-xl bg-white text-black px-4 py-3 font-medium disabled:opacity-50"
          >
            {isSubmitting
              ? "جاري التنفيذ..."
              : isLoginMode
              ? "تسجيل الدخول"
              : "إنشاء حساب"}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsLoginMode((prev) => !prev);
              setErrorMessage("");
              setSuccessMessage("");
            }}
            className="rounded-xl border border-gray-600 px-4 py-3 font-medium"
          >
            {isLoginMode ? "إنشاء حساب جديد" : "عندي حساب بالفعل"}
          </button>
        </div>
      </div>
    </section>
  );
}