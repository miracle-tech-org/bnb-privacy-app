// Local Imports
import { Page } from "components/shared/Page";
import { Welcome } from "./Welcome";
import { Statistics } from "./Statistics";
import { Roles } from "./Roles";
import { PrivacyMatrix } from "./PrivacyMatrix";
import { HowItWorks } from "./HowItWorks";

// ----------------------------------------------------------------------

export default function Home() {
  return (
    <Page title="Confidential payroll">
      <div className="transition-content mt-5 grid grid-cols-12 gap-4 px-(--margin-x) pb-8 sm:gap-5 lg:mt-6 lg:gap-6">
        <div className="col-span-12 lg:col-span-8">
          <Welcome />
        </div>
        <div className="col-span-12 lg:col-span-4">
          <Statistics />
        </div>
        <Roles />
        <div className="col-span-12 lg:col-span-8">
          <PrivacyMatrix />
        </div>
        <div className="col-span-12 lg:col-span-4">
          <HowItWorks />
        </div>
      </div>
    </Page>
  );
}
