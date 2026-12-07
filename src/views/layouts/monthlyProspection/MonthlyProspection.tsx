import "./monthlyProspection.scss";
import { WithAuth } from "../../../utils/middleware/index.ts";
import { useMonthlyProspection } from "../../../hooks/index.ts";
import { MonthlyProspectionContent } from "../../components/index.ts";
function MonthlyProspection() {
  return <MonthlyProspectionContent viewModel={useMonthlyProspection()} />;
}
export default WithAuth(MonthlyProspection);
