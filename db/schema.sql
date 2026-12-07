-- TaxiP schema (MySQL / TiDB compatible). Safe to re-run.
CREATE TABLE IF NOT EXISTS places (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  neighbourhood VARCHAR(100) NOT NULL,
  latitude      DECIMAL(9,6) NOT NULL,
  longitude     DECIMAL(9,6) NOT NULL,
  UNIQUE KEY uq_places_name (name)
);

CREATE TABLE IF NOT EXISTS fare_reports (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  origin      INT NOT NULL,
  destination INT NOT NULL,
  price       INT NOT NULL,
  ride_type   VARCHAR(10) NOT NULL,
  period      VARCHAR(10) NOT NULL,
  report_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reports_origin FOREIGN KEY (origin) REFERENCES places(id),
  CONSTRAINT fk_reports_destination FOREIGN KEY (destination) REFERENCES places(id),
  CONSTRAINT chk_price CHECK (price BETWEEN 100 AND 10000),
  CONSTRAINT chk_diff_places CHECK (origin <> destination),
  CONSTRAINT chk_ride_type CHECK (ride_type IN ('place', 'course')),
  CONSTRAINT chk_period CHECK (period IN ('day', 'night')),
  INDEX idx_reports_lookup (origin, destination, ride_type, period, report_date)
);
