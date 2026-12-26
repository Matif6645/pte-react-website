import { useState } from "react";

const VISAS = [
  ["189", "Skilled Independent"],
  ["190", "Skilled Nominated"],
  ["491", "Skilled Work Regional"],
  ["500", "Student Visa"],
  ["485", "Temporary Graduate"],
  ["482", "Skills in Demand"],
  ["186", "Employer Nomination Scheme"],
  ["494", "Skilled Employer Sponsored Regional"],
  ["820", "Partner Visa"],
  ["801", "Partner Visa Permanent"],
  ["309", "Partner Visa Offshore"],
  ["100", "Partner Migrant Visa"],
  ["600", "Visitor Visa"],
  ["417", "Working Holiday"],
  ["462", "Work and Holiday"],
];

const FIELDS = [
  "Required English level",
  "Accepted English examinations",
  "Minimum overall score",
  "Minimum component scores",
  "Test validity period",
  "English language exemptions",
  "Applicable legislation",
  "Effective date",
];

export default function VisaRequirements() {
  const [visa, setVisa] = useState("189");

  const visaName = VISAS.find(
    ([id]) => id === visa
  )?.[1];

  return (
    <div className="pte-vr__tab-content">
      <label
        className="pte-vr__field-label"
        htmlFor="immigration-visa"
      >
        Select your Australian visa
      </label>

      <select
        id="immigration-visa"
        className="pte-vr__visa-select"
        value={visa}
        onChange={(event) => setVisa(event.target.value)}
      >
        {VISAS.map(([id, name]) => (
          <option key={id} value={id}>
            {id} - {name}
          </option>
        ))}
      </select>

      <div className="pte-vr__detail-table">
        <div className="pte-vr__detail-heading">
          Subclass {visa} - {visaName}
        </div>

        {FIELDS.map((field) => (
          <div
            className="pte-vr__detail-row"
            key={field}
          >
            <strong>{field}</strong>
            <span>Pending verification</span>
          </div>
        ))}
      </div>

      <p className="pte-vr__pending-note">
        This initial directory will be expanded when
        verified visa-specific information is available.
      </p>

      <a
        className="pte-vr__directory-link"
        href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing"
        target="_blank"
        rel="noopener noreferrer"
      >
        View official visa directory
      </a>
    </div>
  );
}