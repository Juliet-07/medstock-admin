import { ChangeEvent, useState } from "react";
import axios from "axios";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";

interface LoginForm {
  email: string;
  password: string;
}

export default function LoginPage() {
  const apiURL = import.meta.env.VITE_REACT_APP_BASE_URL;
  const navigate = useNavigate();
  const { handleSubmit } = useForm<LoginForm>();
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [loginDetails, setLoginDetails] = useState<LoginForm>({
    email: "",
    password: "",
  });

  const { email, password } = loginDetails;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLoginDetails((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const onSubmit = async () => {
    setLoading(true);
    setErrorMessage(null);

    const url = `${apiURL}/auth/login`;

    try {
      const response = await axios.post(url, loginDetails);
      // console.log(response.data, "response");

      const accessToken = response.data.access_token;
      localStorage.setItem("medstock_admin_token", accessToken);

      navigate("/dashboard");
    } catch (error) {
      console.error("Login error:", error);
      setErrorMessage("Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-sm"
      >
        <div className="mb-8 text-center">
          <img
            src="/logo-light.png"
            alt="MedStock AI"
            className="mx-auto mb-4 h-10 w-auto"
          />
          <h1 className="font-display text-2xl font-bold text-foreground">
            Super admin
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to manage MedStock AI
          </p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="glass-card p-6 space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm text-muted-foreground">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              name="email"
              onChange={handleChange}
              placeholder="admin@pharma.com"
              className="bg-muted border-border"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm text-muted-foreground">
              Password
            </Label>
            <Input
              id="password"
              type="password"
              value={password}
              name="password"
              onChange={handleChange}
              placeholder="••••••••"
              className="bg-muted border-border"
            />
          </div>
          <Button type="submit" className="w-full">
            {loading ? (
              <svg
                className="animate-spin h-5 w-5 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.963 7.963 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            ) : (
              "Sign In"
            )}
          </Button>
          {errorMessage && (
            <div className="bg-red-500 text-white text-sm p-4 mt-4 text-center rounded-md">
              {errorMessage}
            </div>
          )}
        </form>
      </motion.div>
    </div>
  );
}
