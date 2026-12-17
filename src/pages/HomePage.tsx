import { Link } from 'react-router-dom';
import { weekends } from '../data/weekends';
import { WeekendCard } from '../components/WeekendCard';
import { CalendarStrip } from '../components/CalendarStrip';

export function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero__inner">
            <p className="eyebrow">ETH Zurich, spring semester 2027</p>
            <h1>AI Project</h1>
            <div className="hero__rule" />
            <dl className="hero__meta">
              <div>
                <dt>Weekends</dt>
                <dd>{weekends.length}</dd>
              </div>
              <div>
                <dt>Period</dt>
                <dd>22 January to 17 April 2027</dd>
              </div>
              <div>
                <dt>Format</dt>
                <dd>Friday 08:00 to 17:00 &amp; Saturday 08:00 to 13:00</dd>
              </div>
              <div>
                <dt>Lecturers</dt>
                <dd>Carlos, Ami</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <h2>The weekends</h2>
            <p>Select a weekend to see its full agenda and materials.</p>
          </div>

          <div className="card-grid">
            {weekends.map((w) => (
              <WeekendCard key={w.id} weekend={w} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <h2>Course calendar</h2>
            <p>Chronological overview of all weekends.</p>
          </div>
          <CalendarStrip />
          <div className="section__cta">
            <Link to="/calendar" className="btn">
              Open full calendar
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
