/**
 * Логотип ROVI.TJ: над буквой I — острый клин, ударение в слове «ровӣ».
 * Правый край клина вертикальный и стоит ровно над правым краем I.
 */
export function RoviWord() {
  return (
    <span className="rovi-w">
      ROV
      <span className="rovi-i">
        I
        <svg viewBox="0 0 92 32" aria-hidden="true" focusable="false">
          <path d="M0 29 L92 0 L92 24Z" />
        </svg>
      </span>
      .TJ
    </span>
  );
}
