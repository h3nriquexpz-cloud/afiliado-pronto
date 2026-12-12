import { FormAuth } from "../form-auth";
export const metadata = { title: "Criar conta" };
export default function Page() {
  return <FormAuth modo="cadastro" />;
}
