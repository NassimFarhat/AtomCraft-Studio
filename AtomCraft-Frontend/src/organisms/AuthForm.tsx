import { useState } from "react";
import type { FormEvent } from "react";
import { Alert, Badge, Button, Field, Heading, Input, PasswordInput, Text } from "@atomscraft/react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { authActions, login, register } from "@/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { BrandMark } from "@/atoms/BrandMark";
import { useEffect } from "react";

export interface AuthFormProps {
  mode: "login" | "register";
}

interface Errors {
  displayName?: string;
  email?: string;
  password?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(
  mode: AuthFormProps["mode"],
  values: { displayName: string; email: string; password: string },
): Errors {
  const errors: Errors = {};
  if (mode === "register" && values.displayName.trim().length < 2)
    errors.displayName = "Enter a name of at least 2 characters.";
  if (!EMAIL.test(values.email)) errors.email = "Enter a valid email address, like ada@example.com.";
  if (values.password.length < 8) errors.password = "Use at least 8 characters.";
  return errors;
}

/** Sign in / create account. Errors are tied to their fields and summarised in an alert. */
export function AuthForm({ mode }: AuthFormProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { status, error } = useAppSelector((state) => state.auth);
  const [values, setValues] = useState({ displayName: "", email: "", password: "" });
  const [errors, setErrors] = useState<Errors>({});
  const from = (location.state as { from?: string } | null)?.from ?? "/studio";
  const isRegister = mode === "register";

  // Clear a stale server error when switching between sign in and create account.
  useEffect(() => {
    dispatch(authActions.clearError());
  }, [dispatch, mode]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validate(mode, values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const action = isRegister
      ? await dispatch(
          register({ email: values.email.trim(), password: values.password, displayName: values.displayName.trim() }),
        )
      : await dispatch(login({ email: values.email.trim(), password: values.password }));
    if (action.meta.requestStatus === "fulfilled") navigate(from, { replace: true });
  };

  return (
    <div className="studio-auth-layout">
      <aside className="studio-auth-aside" aria-labelledby="auth-aside-heading">
        <div className="studio-auth-aside__brand">
          <BrandMark size={40} />
          <span>
            AtomCraft <span className="studio-brand__studio">Studio</span>
          </span>
        </div>
        <Badge variant="soft" tone="primary">
          Design with the real system
        </Badge>
        <Heading id="auth-aside-heading" level={2} size="2">
          From idea to interface, without starting from scratch.
        </Heading>
        <Text tone="secondary">
          Compose with published AtomCraft components, tune your theme, and keep every decision ready to ship.
        </Text>
        <ul className="studio-auth-aside__list">
          <li>Explore the complete component catalogue</li>
          <li>Build reusable compositions in Studio</li>
          <li>Export React code using AtomCraft packages</li>
        </ul>
      </aside>

      <form
        className="studio-auth studio-panel"
        onSubmit={(event) => void submit(event)}
        noValidate
        aria-labelledby="auth-heading"
      >
        <div className="studio-auth__header">
          <Heading id="auth-heading" level={1} size="4">
            {isRegister ? "Create your free account" : "Sign in"}
          </Heading>
          <Text tone="secondary">
            {isRegister ? "Save compositions and use the AI assistant." : "Welcome back. Pick up where you left off."}
          </Text>
        </div>
        {error ? (
          <Alert tone="danger" title={isRegister ? "Could not create the account" : "Could not sign in"} role="alert">
            {error}
          </Alert>
        ) : null}
        {isRegister ? (
          <Field label="Name" required {...(errors.displayName ? { error: errors.displayName } : {})}>
            <Input
              autoComplete="name"
              value={values.displayName}
              onChange={(event) => setValues({ ...values, displayName: event.target.value })}
            />
          </Field>
        ) : null}
        <Field label="Email" required {...(errors.email ? { error: errors.email } : {})}>
          <Input
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => setValues({ ...values, email: event.target.value })}
          />
        </Field>
        <Field
          label="Password"
          required
          description={isRegister ? "At least 8 characters." : undefined}
          {...(errors.password ? { error: errors.password } : {})}
        >
          <PasswordInput
            autoComplete={isRegister ? "new-password" : "current-password"}
            value={values.password}
            onChange={(event) => setValues({ ...values, password: event.target.value })}
          />
        </Field>
        <Button type="submit" loading={status === "loading"} block>
          {isRegister ? "Create account" : "Sign in"}
        </Button>
        <div className="studio-auth__social">
          <Button variant="outline" tone="neutral" disabled block aria-describedby="auth-google-note">
            Continue with Google
          </Button>
          <Text id="auth-google-note" size="xs" tone="tertiary">
            Google sign-in is coming soon.
          </Text>
        </div>
        <Text size="sm" tone="secondary">
          {isRegister ? "Already have an account? " : "New here? "}
          <NavLink to={isRegister ? "/login" : "/register"} state={location.state}>
            {isRegister ? "Sign in" : "Create an account"}
          </NavLink>
        </Text>
      </form>
    </div>
  );
}
