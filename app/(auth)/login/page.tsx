import { FormAuth } from "../form-auth";
export const metadata = { title: "Entrar" };
export default function Page() {
  return <FormAuth modo="login" />;
}
