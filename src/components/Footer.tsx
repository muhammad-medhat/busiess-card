function Footer({ isArabic }: { isArabic: boolean }) {
  return (
    <footer className="card-footer">
      {isArabic ? "نسعد بتواصلكم معنا" : "We'd love to hear from you"}
    </footer>
  );
}

export default Footer;
