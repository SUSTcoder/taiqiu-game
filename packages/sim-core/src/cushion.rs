//! Grounded snooker impact in the inward normal, rail tangent and vertical basis.
//! Based on Mathavan, Jackson & Parkin (2010), doi:10.1243/09544062JMES1964.
//! Integrate in normal impulse, not frame time. All impulses here are per unit mass.
use super::{Ball, Config, V};

#[derive(Clone, Copy)]
pub(super) struct Rebound {
    pub outgoing: f64,
    pub normal_impulse: f64,
    pub tangential: f64,
    pub side: f64,
    pub tilt: V,
}

pub(super) fn impact(ball: &Ball, n: V, speed: f64, c: &Config) -> Rebound {
    let t = n.perp();
    // The rendered contact band sits at 1.25 radii above the bed.
    let h = 0.25_f64;
    let a = (1.0 - h * h).sqrt();
    let mu = 0.14;
    // Rigid rubber is an approximation above 2.5 m/s normal incidence.
    let e = (c.rail_e - 0.035 * (speed - 2.5).max(0.0)).max(0.5);
    let mut vn = -speed;
    let vt0 = ball.vel.dot(t);
    let mut vt = vt0;
    // Angular components in surface-speed units. I = 2 m R² / 5.
    let mut wn = c.r * ball.omega.dot(n);
    let mut wt = c.r * ball.omega.dot(t);
    let mut wz = c.r * ball.wz;
    let mut work = 0.0;
    let step = speed / 64.0;
    for _ in 0..192 {
        // Contact arm R(-a n + h z). Along-rail and up-face friction
        // share a single Coulomb disk. Limit small slips to sticking.
        let st = vt - a * wz - h * wn;
        let su = h * vn + wt;
        let friction = (mu * step / st.hypot(su).max(1e-20)).min(1.0 / 3.5);
        let jt = -st * friction;
        let ju = -su * friction;
        // Downward pressure from the nose is reacted by the cloth.
        let load = h * step - a * ju;
        let bn = vn - wt;
        let bt = vt + wn;
        let bed = (c.slide * load / bn.hypot(bt).max(1e-20)).min(1.0 / 3.5);
        let jn = -bn * bed;
        let jb = -bt * bed;
        let dv = a * step + h * ju + jn;
        // Normal work is proportional to the change of vn² within a
        // constant-force step. Split exactly at peak compression and release.
        let mut fraction = 1.0;
        if vn < 0.0 {
            fraction = (-vn / dv).min(1.0);
            work += e * e * (-vn - 0.5 * fraction * dv) * fraction;
        } else {
            let available = work - (vn + 0.5 * dv);
            if available <= 0.0 {
                fraction = 2.0 * work / (vn + (vn * vn + 2.0 * dv * work).sqrt());
            }
            work = available;
        }
        vn += fraction * dv;
        vt += fraction * (jt + jb);
        wn += 2.5 * fraction * (jb - h * jt);
        wt += 2.5 * fraction * (ju - jn);
        wz -= 2.5 * fraction * a * jt;
        if work <= 0.0 {
            break;
        }
    }
    Rebound {
        outgoing: vn,
        normal_impulse: speed + vn,
        tangential: vt - vt0,
        side: wz / c.r - ball.wz,
        tilt: (n * wn + t * wt) * (1.0 / c.r) - ball.omega,
    }
}
