const CATEGORIES = [
  {
    title: "English examination requirements",
    icon: "graduation-cap",
    color: "superior",
  },
  {
    title: "Visa policy changes",
    icon: "passport",
    color: "proficient",
  },
  {
    title: "Migration legislation",
    icon: "scale-balanced",
    color: "competent",
  },
  {
    title: "Skilled migration and occupation lists",
    icon: "briefcase",
    color: "vocational",
  },
  {
    title: "State nomination updates",
    icon: "location-dot",
    color: "superior",
  },
];

export default function ImmigrationNews() {
  return (
    <div className="pte-vr__tab-content">
      <h3 className="pte-vr__news-heading">
        Latest Australian Immigration Updates
      </h3>

      <div className="pte-vr__news-list">
        {CATEGORIES.map((item) => (
          <article
            key={item.title}
            className={`pte-vr__news-row pte-vr--${item.color}`}
          >
            <span className="pte-vr__news-icon">
              <i
                className={`fa-solid fa-${item.icon}`}
                aria-hidden="true"
              />
            </span>

            <div>
              <strong>{item.title}</strong>
              <p>Awaiting verified updates</p>
            </div>
          </article>
        ))}
      </div>

      <p className="pte-vr__pending-note">
        Live monitoring is not connected yet.
        Approved immigration updates will appear here.
      </p>
    </div>
  );
}