import React, { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import api from "../api/axios";
import { useNavigate, Link } from "react-router-dom";
import { UserPlus } from "lucide-react";

function validationMessage(value) {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    return [...new Set(value.map(validationMessage).filter(Boolean))].join(" ");
  }
  if (!value || typeof value !== "object") return "";
  return validationMessage(value.message) || validationMessage(value.msg);
}

function signupErrorMessage(error) {
  const response = error.response;
  if (!response && error.code === "ERR_NETWORK") {
    return "Could not reach the server. Please try again.";
  }
  if (response?.status >= 400 && response.status < 500) {
    const data = response.data;
    return (
      validationMessage(data?.errors) ||
      validationMessage(data?.detail) ||
      validationMessage(data?.message) ||
      validationMessage(data?.error) ||
      "Could not create your account. Check your details and try again."
    );
  }
  return "Signup failed. Please try again.";
}

export default function Signup() {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);

    try {
      const { data } = await api.post("/auth/signup", form);
      if (typeof data?.token !== "string" || !data.token || !data.user) {
        throw new Error("Invalid signup response");
      }
      login(data.user, data.token);
      navigate("/");
    } catch (err) {
      setError(signupErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16 bg-white p-8 shadow-lg rounded-xl border border-slate-200">

      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-green-100 rounded-full">
          <UserPlus className="w-6 h-6 text-green-700" />
        </div>
        <h1 className="text-2xl font-bold text-slate-800">Create an Account</h1>
      </div>

      <form onSubmit={handleSignup} className="space-y-4">

        <input
          type="text"
          name="first_name"
          placeholder="First Name"
          className="input"
          onChange={handleChange}
          required
        />

        <input
          type="text"
          name="last_name"
          placeholder="Last Name"
          className="input"
          onChange={handleChange}
          required
        />

        <input
          type="email"
          name="email"
          placeholder="Email Address"
          className="input"
          onChange={handleChange}
          required
        />

        <input
          type="password"
          name="password"
          placeholder="Password"
          className="input"
          onChange={handleChange}
          required
        />

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-xl font-semibold shadow disabled:opacity-60"
        >
          {submitting ? "Creating account..." : "Create Account"}
        </button>

      </form>

      <p className="text-sm text-slate-500 mt-4 text-center">
        Already have an account?{" "}
        <Link to="/login" className="text-green-600 font-medium">
          Login here
        </Link>
      </p>

    </div>
  );
}
