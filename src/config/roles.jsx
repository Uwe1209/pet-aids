import { PawPrint, Shield, Stethoscope } from "lucide-react";

export const roleMeta = {
  owner: { label: "Pet Owner", apiRole: "User", dash: "po_dashboard", username: "maya", icon: PawPrint },
  admin: { label: "Admin", apiRole: "Administrator", dash: "admin_dashboard", username: "admin", icon: Shield },
  vet: { label: "Vet Expert", apiRole: "VeterinaryExpert", dash: "vet_dashboard", username: "vet", icon: Stethoscope }
};

export function apiRoleToUi(role) {
  return role === "Administrator" ? "admin" : role === "VeterinaryExpert" ? "vet" : "owner";
}
