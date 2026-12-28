/* =========================================================
   1. THEME TOGGLE & CHART THEME SYNC
   ========================================================= */
const themeToggle = document.getElementById('theme-toggle');
const root = document.documentElement;
const savedTheme = localStorage.getItem('theme') || 'dark';

root.setAttribute('data-theme', savedTheme);
themeToggle.textContent = savedTheme === 'dark' ? '🌙' : '☀️';

let pgChartInstance = null;
let modalChartInstance = null;

function getChartColors() {
  const isLight = root.getAttribute('data-theme') === 'light';
  return {
    text: isLight ? '#373759' : '#cbd5e1',
    grid: isLight ? 'rgba(124, 58, 237, 0.12)' : 'rgba(139, 92, 246, 0.16)',
    palette: ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899']
  };
}

themeToggle.addEventListener('click', () => {
  const current = root.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  themeToggle.textContent = next === 'dark' ? '🌙' : '☀️';
  updateParticlesForTheme(next);
  renderPlaygroundOutput(activeQueryKey, false);
  if (activeProjectId && activeModalTab === 'visual') {
    renderModalTab('visual');
  }
});

/* =========================================================
   2. THREE.JS 3D PARTICLE BACKGROUND (with WebGL guard)
   ========================================================= */
let particlesMaterial = null;

function updateParticlesForTheme(theme) {
  if (!particlesMaterial) return;
  if (theme === 'light') {
    particlesMaterial.opacity = 0.5;
    particlesMaterial.blending = THREE.NormalBlending;
  } else {
    particlesMaterial.opacity = 0.85;
    particlesMaterial.blending = THREE.AdditiveBlending;
  }
  particlesMaterial.needsUpdate = true;
}

(function initParticles() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const particlesGeometry = new THREE.BufferGeometry();
    const count = 2200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 25;
      colors[i] = Math.random() > 0.5 ? 0.55 : 0.04;
    }

    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    particlesMaterial = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    });

    const particles = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particles);
    camera.position.z = 6;
    updateParticlesForTheme(savedTheme);

    let mouseX = 0;
    let mouseY = 0;
    document.addEventListener('mousemove', (e) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      particles.rotation.y = t * 0.045;
      particles.rotation.x = Math.sin(t * 0.1) * 0.14;
      camera.position.x += (mouseX * 0.75 - camera.position.x) * 0.05;
      camera.position.y += (-mouseY * 0.75 - camera.position.y) * 0.05;
      camera.lookAt(scene.position);
      renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  } catch (err) {
    canvas.style.display = 'none';
  }
})();

/* =========================================================
   3. NAVBAR, SCROLL PROGRESS, ACTIVE LINKS & BACK-TO-TOP
   ========================================================= */
const menuToggle = document.getElementById('menu-toggle');
const navLinks = document.getElementById('navLinks');
const scrollProgress = document.getElementById('scroll-progress');
const backToTop = document.getElementById('back-to-top');

menuToggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});

document.querySelectorAll('.nav-links a').forEach((link) => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  });
});

window.addEventListener('scroll', () => {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  scrollProgress.style.width = `${progress}%`;
  backToTop.classList.toggle('visible', scrollTop > 480);
});

backToTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

const sectionIds = ['home', 'about', 'playground', 'skills', 'experience', 'projects', 'contact'];
const navMap = new Map(
  sectionIds.map((id) => [id, document.querySelector(`.nav-link[href="#${id}"]`)])
);

const navObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navMap.forEach((el) => el && el.classList.remove('active'));
      const activeEl = navMap.get(entry.target.id);
      if (activeEl) activeEl.classList.add('active');
    });
  },
  { rootMargin: '-35% 0px -55% 0px' }
);

sectionIds.forEach((id) => {
  const sec = document.getElementById(id);
  if (sec) navObserver.observe(sec);
});

/* =========================================================
   4. SCROLL REVEAL & ANIMATED KPI COUNTERS
   ========================================================= */
const revealElements = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.08 }
);
revealElements.forEach((el) => revealObserver.observe(el));

const counters = document.querySelectorAll('.counter');
const counterObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = Number(el.dataset.target || 0);
      const suffix = el.dataset.suffix || '';
      const duration = 900;
      const start = performance.now();

      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      counterObserver.unobserve(el);
    });
  },
  { threshold: 0.4 }
);
counters.forEach((c) => counterObserver.observe(c));

/* =========================================================
   5. TYPING EFFECT & PHOTO TILT
   ========================================================= */
const typingEl = document.querySelector('.typing');
const texts = [
  'Data Analyst | MIS Executive | BI Developer',
  'SQL • Python • Power BI • Tableau',
  'Turning Operational Data Into Decisions'
];
let textIndex = 0;
let charIndex = 0;
let deleting = false;

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  (function typeLoop() {
    const current = texts[textIndex];
    if (!deleting) {
      typingEl.textContent = current.substring(0, charIndex++);
      if (charIndex > current.length) {
        deleting = true;
        setTimeout(typeLoop, 1800);
        return;
      }
    } else {
      typingEl.textContent = current.substring(0, charIndex--);
      if (charIndex < 0) {
        deleting = false;
        textIndex = (textIndex + 1) % texts.length;
      }
    }
    setTimeout(typeLoop, deleting ? 36 : 72);
  })();
}

const photoTilt = document.getElementById('photo-tilt');
if (photoTilt) {
  photoTilt.addEventListener('mousemove', (e) => {
    const rect = photoTilt.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    photoTilt.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
  });
  photoTilt.addEventListener('mouseleave', () => {
    photoTilt.style.transform = '';
  });
}

/* =========================================================
   6. TOAST UTILITY
   ========================================================= */
const toastEl = document.getElementById('toast');
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

/* =========================================================
   7. REAL PORTFOLIO PROJECT & PLAYGROUND DATA
   ========================================================= */
const PLAYGROUND_DATA = {
  flipkart: {
    filename: '03_business_queries.sql',
    repoNote: 'Repo: Flipkart_Sales_Analytics-SQL-',
    execTime: 'Executed in 12 ms · 4 payment channels',
    resultTitle: 'Revenue & AOV by Payment Method',
    code: `-- Flipkart E-Commerce 360: Payment Mix & AOV
USE flipkart360;

SELECT
    payment_method,
    COUNT(order_id)           AS transaction_count,
    ROUND(SUM(net_amount), 2) AS total_revenue,
    ROUND(AVG(net_amount), 2) AS aov
FROM orders
WHERE status != 'Cancelled'
GROUP BY payment_method
ORDER BY total_revenue DESC;`,
    columns: ['Payment Method', 'Share %', 'Avg Order Value', 'Order Status'],
    rows: [
      ['UPI', '44%', '₹1,840', 'Delivered Focus'],
      ['Credit / Debit Card', '29%', '₹2,690', 'High Ticket'],
      ['Cash on Delivery', '18%', '₹1,320', 'Higher RTO Risk'],
      ['Net Banking & Wallet', '9%', '₹2,110', 'Stable Margin']
    ],
    chartType: 'bar',
    chartLabel: 'Simulated Channel Share (%)',
    labels: ['UPI', 'Cards', 'COD', 'Net Banking'],
    values: [44, 29, 18, 9],
    insight: '<strong>Business Takeaway:</strong> Filtering out cancelled orders isolates realized net revenue and reveals higher ticket sizes on Card payments vs. volume-led UPI checkout.'
  },
  hsbc: {
    filename: 'HSBC_Banking_Risk_SQL_Query.sql',
    repoNote: 'Repo: HSBC-Banking-Risk-Analytics-SQL-Project',
    execTime: 'Executed in 9 ms · 200 customer profiles',
    resultTitle: 'Credit Risk Segmentation Breakdown',
    code: `-- HSBC Banking Risk: Default Rate & High-Risk Exposure
SELECT
    risk_rating,
    COUNT(*) AS customers,
    ROUND(AVG(credit_score), 0) AS avg_credit_score,
    SUM(default_flag) AS defaults,
    ROUND(SUM(default_flag) * 100.0 / COUNT(*), 2) AS default_rate_pct
FROM banking_risk
GROUP BY risk_rating
ORDER BY default_rate_pct DESC;`,
    columns: ['Risk Tier', 'Avg Credit Score', 'KYC Focus', 'Risk Action'],
    rows: [
      ['High Risk (< 600)', '548', 'Enhanced Review', 'Tighten Credit Limit'],
      ['Medium Risk (600–720)', '664', 'Standard Check', 'Monitor 6M Balance'],
      ['Low Risk (> 720)', '782', 'Verified', 'Pre-approved Cross-sell']
    ],
    chartType: 'doughnut',
    chartLabel: 'Simulated Risk Tier Distribution (%)',
    labels: ['Low Risk', 'Medium Risk', 'High Risk'],
    values: [48, 34, 18],
    insight: '<strong>Business Takeaway:</strong> Flagging customers with credit score &lt; 600 alongside active loan exposure and pending KYC gives risk teams an immediate early-warning shortlist.'
  },
  rapido: {
    filename: 'Rapido_KPI_Measures.dax',
    repoNote: 'Repo: Rapido-Ride-Booking-Analytics-Power-BI',
    execTime: 'Evaluated · 103,024 ride bookings',
    resultTitle: 'Booking Outcome Distribution',
    code: `// Rapido Ride-Booking Power BI DAX Measures
Total Bookings = COUNTROWS('Bookings')

Successful Rides =
CALCULATE(
    [Total Bookings],
    'Bookings'[Booking_Status] = "Success"
)

Success Rate % =
DIVIDE([Successful Rides], [Total Bookings], 0)

Avg Vehicle TAT = AVERAGE('Bookings'[V_TAT])`,
    columns: ['Booking Status', 'Dataset Metric Focus', 'Operational Lever'],
    rows: [
      ['Success', 'Completed Fare & Distance', 'Core Revenue Driver'],
      ['Canceled by Driver', 'Vehicle TAT & Peak Zone', 'Incentivize Allocation'],
      ['Canceled by Customer', 'Wait Time (C_TAT)', 'Improve ETA Accuracy'],
      ['Driver Not Found', 'Supply-Demand Gap', 'Dynamic Surge Rebalancing']
    ],
    chartType: 'bar',
    chartLabel: 'Illustrative Funnel Breakdown (%)',
    labels: ['Completed', 'Driver Cancel', 'Customer Cancel', 'No Driver'],
    values: [62, 18, 12, 8],
    insight: '<strong>Business Takeaway:</strong> Segmenting cancellations between Driver vs. Customer alongside Vehicle Turnaround Time (V_TAT) pinpoints whether failure is supply-side or wait-time driven.'
  },
  churn: {
    filename: 'TCA_Churn_Analysis.py',
    repoNote: 'Repo: Customer-Churn-Analysis-TCA-Python-Analysis',
    execTime: 'Executed · 7,043 telecom records (21 cols)',
    resultTitle: 'Contract Type vs. Churn Exposure',
    code: `# Telco Customer Churn (7,043 records) - Data Cleaning & Segmentation
import pandas as pd

df['TotalCharges'] = pd.to_numeric(df['TotalCharges'], errors='coerce').fillna(0)
df['SeniorCitizen'] = df['SeniorCitizen'].map({0: 'No', 1: 'Yes'})

churn_by_contract = (
    df.groupby('Contract')['Churn']
      .value_counts(normalize=True)
      .mul(100).round(1)
)`,
    columns: ['Contract Term', 'Attrition Risk', 'Primary Churn Driver'],
    rows: [
      ['Month-to-Month', 'High (~42%)', 'No lock-in + Electronic Check friction'],
      ['One Year', 'Moderate (~11%)', 'Price sensitivity on Fiber optic'],
      ['Two Year', 'Low (~3%)', 'High tenure & bundled stability']
    ],
    chartType: 'bar',
    chartLabel: 'Illustrative Churn Rate by Contract (%)',
    labels: ['Month-to-Month', 'One Year', 'Two Year'],
    values: [42, 11, 3],
    insight: '<strong>Business Takeaway:</strong> Coercing blank TotalCharges strings safely prevents pipeline failures, while contract segmentation highlights Month-to-Month subscribers for retention offers.'
  }
};

const PROJECTS = {
  flipkart: {
    title: 'Flipkart Sales Analytics',
    tag: 'SQL · MySQL · E-Commerce',
    repo: 'https://github.com/rakeshkm0413/Flipkart_Sales_Analytics-SQL-',
    problem: 'E-commerce teams need accurate visibility into gross vs. net revenue after cancellations, month-over-month order trends, payment channel mix, and weekend vs. weekday buying shifts.',
    approach: [
      'Structured a modular 3-file SQL pipeline: <code>01_schema.sql</code>, <code>02_load_data.sql</code>, and <code>03_business_queries.sql</code> inside the <code>flipkart360</code> database.',
      'Excluded cancelled orders when computing realized net revenue, profit margins, and Average Order Value (AOV).',
      'Built time-series aggregations (Monthly & Quarter-over-Quarter) alongside payment-method and order-status share breakdowns.'
    ],
    outcome: 'Delivered reproducible SQL reporting queries and accompanying Excel summary (<code>Flipkart_Sales_Analytics (SQL).xlsx</code>) for category and finance reviews.',
    schema: [
      ['order_id', 'Unique order identifier'],
      ['status', 'Delivered, Cancelled, Returned, Processing'],
      ['gross_amount / net_amount', 'Pre- and post-discount order revenue'],
      ['profit', 'Order-level net profit contribution'],
      ['payment_method', 'UPI, Credit Card, COD, Net Banking'],
      ['year / month / quarter', 'Time intelligence columns for MoM & QoQ trends']
    ],
    code: PLAYGROUND_DATA.flipkart.code,
    chartType: 'bar',
    chartLabels: PLAYGROUND_DATA.flipkart.labels,
    chartValues: PLAYGROUND_DATA.flipkart.values,
    chartTitle: 'Illustrative Payment Channel Mix (%)'
  },
  rapido: {
    title: 'Rapido Ride Booking Dashboard',
    tag: 'Power BI · DAX · Logistics',
    repo: 'https://github.com/rakeshkm0413/Rapido-Ride-Booking-Analytics-Power-BI',
    problem: 'High cancellation rates and uneven vehicle allocation erode ride-hailing margins. Operations teams need clear visibility into success rates, Turnaround Time (TAT), and driver/customer ratings across 103,024 bookings.',
    approach: [
      'Modeled <code>Bookings.csv</code> (103,024 records) in Power BI covering Bike, Auto, and Prime Sedan/SUV segments.',
      'Created custom DAX measures for Total Bookings, Ride Success Rate %, Cancellation Reasons, Revenue by Vehicle Category, and V_TAT / C_TAT.',
      'Designed executive KPI cards and breakdown visuals to separate driver-initiated vs. customer-initiated cancellations.'
    ],
    outcome: 'Enabled clear tracking of booking efficiency, peak cancellation bottlenecks, and vehicle-tier revenue contribution.',
    schema: [
      ['Booking_ID', 'Unique identifier per ride request'],
      ['Booking_Status', 'Success, Canceled by Driver, Canceled by Customer'],
      ['Vehicle_Type', 'Bike, Auto, Prime Sedan, Mini, etc.'],
      ['V_TAT / C_TAT', 'Vehicle and Customer Turnaround Time'],
      ['Booking_Value & Ride_Distance', 'Fare revenue and trip distance (km)'],
      ['Driver_Ratings / Customer_Rating', 'Two-way service quality scores']
    ],
    code: PLAYGROUND_DATA.rapido.code,
    chartType: 'doughnut',
    chartLabels: PLAYGROUND_DATA.rapido.labels,
    chartValues: PLAYGROUND_DATA.rapido.values,
    chartTitle: 'Illustrative Booking Status Mix (%)'
  },
  churn: {
    title: 'Customer Churn Analysis (TCA)',
    tag: 'Python · Pandas · Seaborn · Telecom',
    repo: 'https://github.com/rakeshkm0413/Customer-Churn-Analysis-TCA-Python-Analysis',
    problem: 'Acquiring new telecom subscribers costs far more than retaining existing ones. Marketing teams need to pinpoint which service plans, billing methods, and tenure cohorts drive churn.',
    approach: [
      'Cleaned <code>Customer Churn.csv</code> (7,043 rows, 21 features), safely coercing non-numeric <code>TotalCharges</code> entries and mapping binary indicators.',
      'Analyzed churn rates across Contract type, Internet Service (Fiber optic vs. DSL), Payment Method, and Tenure.',
      'Visualized multi-dimensional attrition drivers in <code>TCA.ipynb</code> using Seaborn and Matplotlib with bar labels.'
    ],
    outcome: 'Surfaced Month-to-Month contracts and Electronic Check friction as primary attrition segments for targeted retention outreach.',
    schema: [
      ['customerID', 'Unique subscriber key (7,043 rows)'],
      ['tenure', 'Months stayed with the telecom provider'],
      ['Contract', 'Month-to-month, One year, Two year'],
      ['InternetService', 'DSL, Fiber optic, No'],
      ['MonthlyCharges / TotalCharges', 'Billing metrics cleaned to numeric'],
      ['Churn', 'Target label (Yes / No)']
    ],
    code: PLAYGROUND_DATA.churn.code,
    chartType: 'bar',
    chartLabels: PLAYGROUND_DATA.churn.labels,
    chartValues: PLAYGROUND_DATA.churn.values,
    chartTitle: 'Illustrative Churn Rate by Contract (%)'
  },
  hsbc: {
    title: 'HSBC Banking Risk Analytics',
    tag: 'SQL · MySQL · Banking Risk',
    repo: 'https://github.com/rakeshkm0413/HSBC-Banking-Risk-Analytics-SQL-Project',
    problem: 'Retail banks must monitor loan default exposure, creditworthiness, and KYC verification status early to minimize portfolio credit losses.',
    approach: [
      'Designed the <code>hsbc_banking_risk</code> MySQL schema with 16 structured customer, balance, credit score, and loan fields across 200 profiles.',
      'Implemented data quality checks (null checks on <code>credit_score</code>, distinct <code>default_flag</code> validation) before analytical querying.',
      'Built queries calculating portfolio-wide default rate %, defaults by loan type, and high-risk alerts (<code>credit_score &lt; 600</code>).'
    ],
    outcome: 'Provided a repeatable SQL risk-screening toolkit to segment Low/Medium/High-risk accounts and regional loan exposure.',
    schema: [
      ['customer_id', 'Primary key'],
      ['credit_score', 'Numeric customer credit rating'],
      ['annual_income_inr / loan_amount_inr', 'Income and active loan exposure'],
      ['loan_type', 'Personal, Home, Auto, Business loan categories'],
      ['default_flag', 'Binary indicator (1 = Default, 0 = No Default)'],
      ['kyc_status / risk_rating', 'Verified/Pending & Low/Medium/High']
    ],
    code: PLAYGROUND_DATA.hsbc.code,
    chartType: 'doughnut',
    chartLabels: PLAYGROUND_DATA.hsbc.labels,
    chartValues: PLAYGROUND_DATA.hsbc.values,
    chartTitle: 'Illustrative Portfolio Risk Distribution (%)'
  },
  ba: {
    title: 'British Airways Satisfaction Dashboard',
    tag: 'Tableau · Aviation CX',
    repo: 'https://github.com/rakeshkm0413/British-Airways-Customer-Satisfaction-Analytics-Tableau',
    problem: 'Airline customer loyalty depends on specific inflight touchpoints. Leadership needs to see how seat comfort, cabin staff, catering, and value for money differ across cabin classes and traveler types.',
    approach: [
      'Combined <code>British Airways Reviews.twbx</code> with <code>Countries.csv</code> to enable continent and origin-country geographic analysis.',
      'Tracked key 1–5 service ratings alongside Overall Rating (1–10) and binary <code>Recommended</code> loyalty status.',
      'Segmented dashboards by Traveller Type (Business, Solo/Couple/Family Leisure) and Seat Class.'
    ],
    outcome: 'Built an executive Tableau dashboard linking cabin service quality dimensions directly to net recommendation rates.',
    schema: [
      ['Overall Rating', 'Passenger satisfaction score (1–10)'],
      ['Seat Comfort / Cabin Staff Service', 'Core inflight ratings (1–5)'],
      ['Food & Beverages / Entertainment', 'Hospitality & amenity ratings (1–5)'],
      ['Type Of Traveller', 'Business, Couple/Family/Solo Leisure'],
      ['Seat Type', 'Economy, Premium Economy, Business, First'],
      ['Origin Country', 'Joined with Countries.csv for geo mapping']
    ],
    code: `// Tableau Calculated Fields — British Airways CX
// Net Recommendation Rate %
SUM(IF [Recommended] = "Yes" THEN 1 ELSE 0 END) / COUNT([Recommended])

// Composite Service Score
([Seat Comfort] + [Cabin Staff Service] + [Food & Beverages] + [Value For Money]) / 4`,
    chartType: 'bar',
    chartLabels: ['Cabin Staff', 'Seat Comfort', 'Entertainment', 'Food & Bev', 'Value'],
    chartValues: [3.9, 3.4, 3.3, 3.1, 3.0],
    chartTitle: 'Illustrative Service Dimension Benchmark (out of 5)'
  },
  diwali: {
    title: 'Diwali Sales Data Analytics',
    tag: 'Python · Pandas · Seaborn · Retail',
    repo: 'https://github.com/rakeshkm0413/Diwali-Sales-Data-Analytics-Python',
    problem: 'During peak Diwali shopping surges, retail teams must know which age groups, genders, occupations, and states drive revenue so inventory and ad spend focus on high-converting segments.',
    approach: [
      'Cleaned <code>Diwali Sales Data.csv</code> (11,251 raw records) by dropping empty columns, removing nulls, and casting <code>Amount</code> to integer.',
      'Performed demographic and geographic EDA using Pandas, NumPy, Matplotlib, and Seaborn.',
      'Ranked top Indian states, occupations (IT, Healthcare, Aviation), and product categories by order count and total spend.'
    ],
    outcome: 'Identified high-spending age-gender cohorts and top-performing states to guide festive inventory allocation and marketing.',
    schema: [
      ['User_ID & Cust_name', 'Customer identifiers (11,251 raw records)'],
      ['Gender & Age Group', 'Demographic segmentation buckets'],
      ['State & Zone', 'Regional sales distribution across India'],
      ['Occupation', 'Buyer profession sector'],
      ['Product_Category', 'Apparel, Electronics, Food, Footwear, etc.'],
      ['Orders & Amount', 'Purchase volume and spend (INR)']
    ],
    code: `# Diwali Sales EDA (11,251 records)
import pandas as pd
import seaborn as sns

df.dropna(inplace=True)
df['Amount'] = df['Amount'].astype(int)

top_states = (
    df.groupby('State', as_index=False)['Amount']
      .sum()
      .sort_values(by='Amount', ascending=False)
      .head(5)
)`,
    chartType: 'bar',
    chartLabels: ['Food', 'Clothing', 'Electronics', 'Footwear', 'Furniture'],
    chartValues: [34, 28, 19, 11, 8],
    chartTitle: 'Illustrative Category Revenue Share (%)'
  }
};

/* =========================================================
   8. INTERACTIVE ANALYTICS PLAYGROUND
   ========================================================= */
let activeQueryKey = 'flipkart';
let activeViewMode = 'chart';

const pgCodeEl = document.getElementById('pg-code');
const pgFilenameEl = document.getElementById('pg-filename');
const pgRepoNoteEl = document.getElementById('pg-repo-note');
const pgExecMetaEl = document.getElementById('pg-exec-meta');
const pgResultTitleEl = document.getElementById('pg-result-title');
const pgInsightEl = document.getElementById('pg-insight');
const pgChartWrap = document.getElementById('pg-chart-wrap');
const pgTableWrap = document.getElementById('pg-table-wrap');
const pgRunBtn = document.getElementById('pg-run-btn');
const pgCopyBtn = document.getElementById('pg-copy-btn');

function renderPlaygroundTable(item) {
  const thead = `<thead><tr>${item.columns.map((c) => `<th>${c}</th>`).join('')}</tr></thead>`;
  const tbody = `<tbody>${item.rows
    .map((r) => `<tr>${r.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
    .join('')}</tbody>`;
  pgTableWrap.innerHTML = `<table class="data-table">${thead}${tbody}</table>`;
}

function renderPlaygroundChart(item) {
  const canvas = document.getElementById('pg-chart');
  if (!canvas || typeof Chart === 'undefined') return;
  const theme = getChartColors();

  if (pgChartInstance) {
    pgChartInstance.destroy();
  }

  pgChartInstance = new Chart(canvas, {
    type: item.chartType,
    data: {
      labels: item.labels,
      datasets: [
        {
          label: item.chartLabel,
          data: item.values,
          backgroundColor: theme.palette.slice(0, item.labels.length),
          borderColor: 'transparent',
          borderRadius: item.chartType === 'bar' ? 8 : 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: item.chartType === 'doughnut',
          labels: { color: theme.text, font: { family: 'Poppins', size: 11 } }
        }
      },
      scales:
        item.chartType === 'doughnut'
          ? {}
          : {
              x: {
                ticks: { color: theme.text, font: { family: 'Poppins', size: 11 } },
                grid: { display: false }
              },
              y: {
                ticks: { color: theme.text, font: { family: 'Poppins', size: 11 } },
                grid: { color: theme.grid }
              }
            }
    }
  });
}

function renderPlaygroundOutput(key, simulateRun = false) {
  activeQueryKey = key;
  const item = PLAYGROUND_DATA[key];
  if (!item) return;

  pgFilenameEl.textContent = item.filename;
  pgRepoNoteEl.textContent = item.repoNote;
  pgResultTitleEl.textContent = item.resultTitle;
  pgCodeEl.textContent = item.code;
  pgInsightEl.innerHTML = item.insight;
  renderPlaygroundTable(item);

  if (simulateRun) {
    pgExecMetaEl.textContent = 'Running...';
    setTimeout(() => {
      pgExecMetaEl.textContent = item.execTime;
      renderPlaygroundChart(item);
    }, 220);
  } else {
    pgExecMetaEl.textContent = item.execTime;
    renderPlaygroundChart(item);
  }
}

document.querySelectorAll('.pg-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.pg-tab').forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    renderPlaygroundOutput(btn.dataset.query, true);
  });
});

document.querySelectorAll('.view-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.view-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeViewMode = btn.dataset.view;
    pgChartWrap.classList.toggle('hidden', activeViewMode !== 'chart');
    pgTableWrap.classList.toggle('hidden', activeViewMode !== 'table');
  });
});

pgRunBtn.addEventListener('click', () => {
  renderPlaygroundOutput(activeQueryKey, true);
  showToast('Query executed — interactive preview updated');
});

pgCopyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(PLAYGROUND_DATA[activeQueryKey].code);
    showToast('Code copied to clipboard');
  } catch {
    showToast('Copy failed — select and copy manually');
  }
});

renderPlaygroundOutput('flipkart', false);

/* =========================================================
   9. FILTER BAR LOGIC (Skills, Experience, Projects)
   ========================================================= */
function bindFilterGroup(containerId, selector, attrName, matchFn) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const buttons = container.querySelectorAll('.filter-pill');
  const items = document.querySelectorAll(selector);

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const val = btn.dataset[attrName];
      items.forEach((item) => {
        const show = val === 'all' || matchFn(item, val);
        item.classList.toggle('hidden', !show);
        if (show) item.classList.add('active');
      });
    });
  });
}

bindFilterGroup('skill-filters', '#skills-grid .skill-card', 'skillCat', (el, val) => el.dataset.cat === val);
bindFilterGroup('exp-filters', '#timeline .timeline-item', 'exp', (el, val) => el.dataset.expType === val);
bindFilterGroup('project-filters', '#projects-grid .project-card', 'filter', (el, val) => el.dataset.tech === val);

/* =========================================================
   10. CASE STUDY MODAL & RESUME MODAL
   ========================================================= */
const projectModal = document.getElementById('project-modal');
const modalTitle = document.getElementById('modal-title');
const modalTag = document.getElementById('modal-tag');
const modalBody = document.getElementById('modal-body');
const modalGithubLink = document.getElementById('modal-github-link');

let activeProjectId = null;
let activeModalTab = 'overview';

function renderModalTab(tab) {
  activeModalTab = tab;
  const proj = PROJECTS[activeProjectId];
  if (!proj) return;

  if (modalChartInstance) {
    modalChartInstance.destroy();
    modalChartInstance = null;
  }

  if (tab === 'overview') {
    modalBody.innerHTML = `
      <h4>Business Problem</h4>
      <p>${proj.problem}</p>
      <h4>Analytical Approach</h4>
      <ul>${proj.approach.map((step) => `<li>${step}</li>`).join('')}</ul>
      <h4>Key Outcome</h4>
      <p>${proj.outcome}</p>
    `;
  } else if (tab === 'schema') {
    modalBody.innerHTML = `
      <h4>Dataset Fields &amp; Structure</h4>
      <table class="data-table">
        <thead><tr><th>Column / Metric</th><th>Description</th></tr></thead>
        <tbody>${proj.schema.map(([col, desc]) => `<tr><td><code>${col}</code></td><td>${desc}</td></tr>`).join('')}</tbody>
      </table>
    `;
  } else if (tab === 'code') {
    modalBody.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <h4 style="margin:0;">Representative Implementation</h4>
        <button type="button" class="mini-btn" id="modal-copy-code">Copy Snippet</button>
      </div>
      <pre class="modal-code-box"><code></code></pre>
    `;
    modalBody.querySelector('code').textContent = proj.code;
    modalBody.querySelector('#modal-copy-code').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(proj.code);
        showToast('Snippet copied to clipboard');
      } catch {
        showToast('Unable to copy automatically');
      }
    });
  } else if (tab === 'visual') {
    modalBody.innerHTML = `
      <h4>${proj.chartTitle}</h4>
      <div class="modal-chart-wrap"><canvas id="modal-chart"></canvas></div>
    `;
    const canvas = document.getElementById('modal-chart');
    if (canvas && typeof Chart !== 'undefined') {
      const theme = getChartColors();
      modalChartInstance = new Chart(canvas, {
        type: proj.chartType,
        data: {
          labels: proj.chartLabels,
          datasets: [
            {
              label: proj.chartTitle,
              data: proj.chartValues,
              backgroundColor: theme.palette.slice(0, proj.chartLabels.length),
              borderColor: 'transparent',
              borderRadius: proj.chartType === 'bar' ? 8 : 0
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: proj.chartType === 'doughnut',
              labels: { color: theme.text, font: { family: 'Poppins', size: 12 } }
            }
          },
          scales:
            proj.chartType === 'doughnut'
              ? {}
              : {
                  x: { ticks: { color: theme.text }, grid: { display: false } },
                  y: { ticks: { color: theme.text }, grid: { color: theme.grid } }
                }
        }
      });
    }
  }
}

function openProjectModal(id) {
  const proj = PROJECTS[id];
  if (!proj) return;
  activeProjectId = id;
  modalTitle.textContent = proj.title;
  modalTag.textContent = proj.tag;
  modalGithubLink.href = proj.repo;

  document.querySelectorAll('.modal-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.mtab === 'overview');
  });
  renderModalTab('overview');
  projectModal.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeProjectModal() {
  projectModal.hidden = true;
  document.body.style.overflow = '';
  if (modalChartInstance) {
    modalChartInstance.destroy();
    modalChartInstance = null;
  }
}

document.querySelectorAll('[data-open-project]').forEach((btn) => {
  btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject));
});

document.querySelectorAll('.modal-tab').forEach((tabBtn) => {
  tabBtn.addEventListener('click', () => {
    document.querySelectorAll('.modal-tab').forEach((b) => b.classList.remove('active'));
    tabBtn.classList.add('active');
    renderModalTab(tabBtn.dataset.mtab);
  });
});

document.getElementById('modal-close').addEventListener('click', closeProjectModal);
document.getElementById('modal-close-footer').addEventListener('click', closeProjectModal);
projectModal.addEventListener('click', (e) => {
  if (e.target === projectModal) closeProjectModal();
});

const resumeModal = document.getElementById('resume-modal');
const resumeFrameWrap = document.getElementById('resume-frame-wrap');

function closeResumeModal() {
  resumeModal.hidden = true;
  document.body.style.overflow = '';
  if (resumeFrameWrap) resumeFrameWrap.innerHTML = '';
}

document.getElementById('open-resume-modal').addEventListener('click', () => {
  if (resumeFrameWrap) {
    resumeFrameWrap.innerHTML = '<iframe title="Rakesh Kumar Mistri Resume PDF" src="./assets/Rakesh_Kumar_Mistri_Resume.pdf" class="resume-frame"></iframe>';
  }
  resumeModal.hidden = false;
  document.body.style.overflow = 'hidden';
});
document.getElementById('resume-close').addEventListener('click', closeResumeModal);
document.getElementById('resume-close-footer').addEventListener('click', closeResumeModal);
resumeModal.addEventListener('click', (e) => {
  if (e.target === resumeModal) closeResumeModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!projectModal.hidden) closeProjectModal();
    if (!resumeModal.hidden) closeResumeModal();
  }
});

/* =========================================================
   11. COPY CONTACT CHIPS & FORMSPREE CONTACT FORM
   ========================================================= */
document.querySelectorAll('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      showToast(`Copied: ${btn.dataset.copy}`);
    } catch {
      showToast('Copy failed — please copy manually');
    }
  });
});

const form = document.getElementById('contact-form');
const statusEl = document.getElementById('form-status');
const sendBtn = document.getElementById('send-btn');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const botField = form.querySelector('input[name="bot-field"]');
  if (botField && botField.value.trim() !== '') {
    return;
  }

  const nameVal = form.name.value.trim();
  const emailVal = form.email.value.trim();
  const messageVal = form.message.value.trim();

  if (!nameVal || !emailVal || !messageVal) {
    statusEl.textContent = 'Please fill in your name, email, and message.';
    statusEl.className = 'form-status error';
    return;
  }

  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.textContent = 'SENDING...';
  }
  statusEl.textContent = 'Sending message...';
  statusEl.className = 'form-status';

  const netlifyPayload = new URLSearchParams(new FormData(form)).toString();
  const isNetlifyHost = window.location.hostname.endsWith('netlify.app');
  const netlifyBackup = isNetlifyHost
    ? fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: netlifyPayload
      }).catch(() => null)
    : Promise.resolve(null);

  try {
    const [emailRes] = await Promise.all([
      fetch('https://formsubmit.co/ajax/rakeshkumarmistri010413@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          name: nameVal,
          email: emailVal,
          message: messageVal,
          _replyto: emailVal,
          _subject: `New Portfolio Message from ${nameVal}`,
          _template: 'table',
          _captcha: 'false'
        })
      }),
      netlifyBackup
    ]);

    const result = await emailRes.json().catch(() => ({}));
    const delivered = emailRes.ok && (result.success === true || result.success === 'true');

    if (delivered) {
      statusEl.textContent = '✅ Message sent! Thank you — I will reply soon.';
      statusEl.className = 'form-status success';
      form.reset();
      showToast('Message sent to Rakesh!');
    } else if (typeof result.message === 'string' && /activat/i.test(result.message)) {
      statusEl.textContent = '⚠️ First-time form activation email was sent to rakeshkumarmistri010413@gmail.com. Open Gmail and click "Activate Form" once to enable email delivery.';
      statusEl.className = 'form-status error';
    } else {
      throw new Error(result.message || 'Email delivery failed');
    }
  } catch (err) {
    const mailtoHref = `mailto:rakeshkumarmistri010413@gmail.com?subject=${encodeURIComponent(`Portfolio Inquiry from ${nameVal}`)}&body=${encodeURIComponent(`Name: ${nameVal}\nEmail: ${emailVal}\n\n${messageVal}`)}`;
    statusEl.innerHTML = `❌ Could not deliver automatically. Please <a href="${mailtoHref}">send via your email app</a> directly.`;
    statusEl.className = 'form-status error';
  } finally {
    if (sendBtn) {
      sendBtn.disabled = false;
      sendBtn.textContent = 'SEND MESSAGE ↗';
    }
  }
});
