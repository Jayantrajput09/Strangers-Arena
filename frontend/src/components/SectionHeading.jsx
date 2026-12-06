function SectionHeading({ eyebrow, title, description, align = "left" }) {
  return (
    <header className={`section-heading align-${align}`}>
      {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
      {title ? <h2 className="section-title">{title}</h2> : null}
      {description ? (
        <p className="section-description">{description}</p>
      ) : null}
    </header>
  );
}

export default SectionHeading;