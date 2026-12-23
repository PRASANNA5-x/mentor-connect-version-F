import User from '../models/User.js';
import connectDB from '../config/db.js';
import { fileURLToPath } from 'url';

const FIELD_TEMPLATES = {
  Software: {
    companies: ['TCS Nashik', 'Persistent Systems', 'Winjit Technologies', 'ESDS Software', 'eInfochips', 'Tech Mahindra', 'Wipro Digital', 'Zensar Labs', 'Cuelogic', 'Infosys BPM'],
    headlines: ['Principal Full-Stack Engineer', 'Cloud & DevOps Architect', 'Senior React & TypeScript Lead', 'AI/ML Systems Engineer', 'Mobile App Architect', 'Cybersecurity Specialist', 'Backend Platform Lead', 'Data Engineering Manager', 'QA Automation Lead', 'Product Engineering Director'],
    skills: ['React', 'Node.js', 'TypeScript', 'AWS', 'Docker', 'Python', 'System Design', 'MongoDB'],
    names: ['Aarav Kulkarni', 'Sneha Deshmukh', 'Rohan Joshi', 'Priya Patwardhan', 'Vikram Gokhale', 'Ananya Shinde', 'Karan Bhosale', 'Meera Chitale', 'Siddharth Pawar', 'NehaSawant'],
  },
  Agriculture: {
    companies: ['Sahyadri Farms', 'Nashik Agro Tech', 'Godavari Agri Solutions', 'Sula Vineyards Agri', 'Mahyco Seeds', 'KisanKraft', 'GreenHarvest India', 'Deccan Drip Irrigation', 'AgriNext Labs', 'MahaGrapes Co-op'],
    headlines: ['Precision Agri-Tech Consultant', 'Viticulture & Export Specialist', 'Soil & Water Management Lead', 'Hydroponics & Greenhouse Expert', 'Agri Supply Chain Director', 'Organic Certification Advisor', 'Drone & IoT Farming Lead', 'Post-Harvest Cold Chain Expert', 'Seed Genetics Researcher', 'Agri-Fintech Strategist'],
    skills: ['Precision Farming', 'Drip Irrigation', 'Agri Supply Chain', 'Hydroponics', 'Soil Science', 'Export Compliance'],
    names: ['Rajeshwar Patil', 'Sunita Gaikwad', 'Mahesh Nikam', 'Kavita Tidke', 'Dinesh Borse', 'Pallavi Aher', 'Santosh Sonawane', 'Usha Jadhav', 'Nitin More', 'Vandana Kadam'],
  },
  Mechanical: {
    companies: ['Bosch Nashik', 'Mahindra & Mahindra', 'CEAT Tyres', 'Eaton Industrial', 'Larsen & Toubro', 'Crompton Greaves', 'Atlas Copco', 'Kirloskar Pneumatic', 'VIP Industries', 'Siemens Nashik'],
    headlines: ['EV Powertrain Lead Engineer', 'CNC & Precision Tooling Head', 'CAD/CAM Design Specialist', 'Plant Reliability Manager', 'Robotics & Automation Engineer', 'Thermal Systems Architect', 'Quality & Six Sigma Black Belt', 'Industrial Mechatronics Lead', 'Supply Chain & Lean Manager', 'R&D Mechanical Director'],
    skills: ['SolidWorks', 'AutoCAD', 'Lean Manufacturing', 'Six Sigma', 'EV Systems', 'CNC Machining', 'FEA'],
    names: ['Prakash Deshpande', 'Ashwini Kulkarni', 'Suresh Chaudhari', 'Deepak Wagh', 'Manisha Phadke', 'Yogesh Bhamare', 'RameshwarKale', 'Swati Ranade', 'Ajit Suryawanshi', 'Poonam Chavan'],
  },
  Design: {
    companies: ['Studio Sahyadri', 'PixelCraft Nashik', 'DesignHive India', 'BrandForge Studio', 'UXWorks Digital', 'KalaKriti Lab', 'Form & Function', 'Aakar Architecture', 'Verve Creative', 'CraftUI Collective'],
    headlines: ['Lead Product Designer', 'Design Systems Architect', 'UX Research Strategist', 'Brand & Identity Director', 'Industrial Product Designer', 'Motion & Interaction Lead', 'Accessibility UX Specialist', 'Packaging & Print Director', 'Spatial & Interior Designer', 'Creative Design Mentor'],
    skills: ['Figma', 'Design Systems', 'UX Research', 'Prototyping', 'Brand Identity', 'Typography', 'Accessibility'],
    names: ['Isha Nadkarni', 'Tanmay Oak', 'Rutuja Paranjape', 'Aditya Khare', 'Gauri Lele', 'Omkar Sathaye', 'Nandini Kelkar', 'Varun Gokhale', 'Shruti Bedekar', 'Pranav Modak'],
  },
  Marketing: {
    companies: ['GrowthPulse Nashik', 'MarathiDigital Media', 'BrandElevate', 'AdCraft India', 'SocialSphere', 'Reach360 Agency', 'D2C Growth Lab', 'MarketMinds', 'ClickBridge Digital', 'SparkMedia Co'],
    headlines: ['Performance Marketing Head', 'B2B SaaS Growth Strategist', 'Brand & Content Director', 'SEO & Organic Growth Lead', 'D2C E-Commerce Strategist', 'Influencer & PR Manager', 'Marketing Analytics Lead', 'Regional Campaign Director', 'Product Marketing Manager', 'CRM & Retention Strategist'],
    skills: ['SEO', 'Performance Ads', 'Content Strategy', 'Google Analytics', 'B2B Growth', 'Brand Positioning'],
    names: ['Riya Tendulkar', 'Abhishek Marathe', 'Pooja Vaidya', 'Nikhil Limaye', 'Sonal Kamat', 'Harshad Patki', 'Ketaki Dixit', 'Tushar Moghe', 'Aditi Kulkarni', 'Sameer Deodhar'],
  },
  Finance: {
    companies: ['Nashik FinServe', 'Kulkarni & Associates CA', 'Sahyadri Wealth', 'Deccan Capital', 'FinBridge Advisory', 'MahaCo-op Bank', 'TaxCraft India', 'Vikas Equity Partners', 'Bharat Microfinance', 'Apex Audit LLP'],
    headlines: ['Chartered Accountant & Tax Lead', 'Startup Fundraising Advisor', 'Wealth & Portfolio Manager', 'Corporate Finance Controller', 'GST & Compliance Specialist', 'FinTech Risk Analyst', 'MSME Credit Strategist', 'Equity Research Analyst', 'Valuation & M&A Consultant', 'Personal Finance Educator'],
    skills: ['Financial Modeling', 'Taxation & GST', 'Startup Fundraising', 'Valuation', 'Risk Management', 'Auditing'],
    names: ['charudatta Joshi', 'Vaishali Gokhale', 'Milind Apte', 'Shilpa Phansalkar', 'Gaurav Ranadive', 'Medha Karve', 'Raghavendra Rao', 'Supriya Oak', 'Hemant Gadgil', 'Anjali Bapat'],
  },
  Healthcare: {
    companies: ['Sahyadri Hospital Nashik', 'Wockhardt Nashik', 'Apollo Clinic', 'Ashoka Medicover', 'Niramay Diagnostics', 'Suyash Pharma', 'MedTech India', 'LifeCare Biotech', 'AyurVeda Research', 'CureWell Health'],
    headlines: ['Clinical Research Director', 'Healthcare Operations Lead', 'Biotech Quality Specialist', 'Medical Device Regulatory Lead', 'Hospital Administration Head', 'Digital Health Product Lead', 'Pharmacovigilance Manager', 'Public Health Strategist', 'Diagnostic Lab Director', 'Telemedicine Systems Advisor'],
    skills: ['Clinical Trials', 'Hospital Management', 'Regulatory Affairs', 'Biotech QA', 'Telemedicine', 'Public Health'],
    names: ['Dr. Rajeshwari Patwardhan', 'Dr. Vivek Deshpande', 'Dr. Madhuri Kulkarni', 'Dr. Sanjay Shirodkar', 'Dr. Pallavi Joshi', 'Dr. Amol Shinde', 'Dr. Rekha Bhosale', 'Dr. Prasad Kulkarni', 'Dr. Smita Sawant', 'Dr. Rohan Gadre'],
  },
  Civil: {
    companies: ['Nashik Infra Projects', 'Ashoka Buildcon', 'Godavari Constructions', 'SmartCity Nashik Cell', 'StructDesign Consultants', 'MahaMetro Engineering', 'GreenBuild Architects', 'Kumbh Infra Works', 'Apex Surveying', 'Sahyadri Structural'],
    headlines: ['Principal Structural Engineer', 'Smart City Urban Planner', 'Highway & Bridge Project Lead', 'Green Building & LEED Advisor', 'BIM & Revit Lead', 'Geotechnical Consultant', 'Water Resources Engineer', 'Construction Project Director', 'Quantity Surveying Lead', 'Sustainable Infra Strategist'],
    skills: ['AutoCAD Civil 3D', 'STAAD.Pro', 'BIM / Revit', 'Project Management', 'Structural Design', 'Green Building'],
    names: ['Er. Vishwas Patil', 'Er. Archana Deshmukh', 'Er. Pramod Nikam', 'Er. Sonali Kulkarni', 'Er. Mohan Jadhav', 'Er. Rupali Pawar', 'Er. Santosh Borse', 'Er. Kalyani Aher', 'Er. Deepak Kadam', 'Er. Smita Sonawane'],
  },
};

export async function ensureSeedMentors() {
  const fields = Object.keys(FIELD_TEMPLATES);
  let createdCount = 0;

  for (let fIdx = 0; fIdx < fields.length; fIdx++) {
    const field = fields[fIdx];
    const tpl = FIELD_TEMPLATES[field];

    const existingInField = await User.countDocuments({
      role: 'mentor',
      industries: field,
      isActive: true,
    });

    if (existingInField >= 10) continue;

    for (let i = 0; i < 10; i++) {
      const email = `mentor.${field.toLowerCase()}.${i + 1}@mentorconnect.local`;
      const exists = await User.findOne({ email }).select('_id').lean();
      if (exists) continue;

      const rawName = tpl.names[i] || `${field} Mentor ${i + 1}`;
      const name = rawName.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
      const headline = tpl.headlines[i % tpl.headlines.length];
      const company = tpl.companies[i % tpl.companies.length];
      const phone = `+9198${String(fIdx + 1).padStart(2, '0')}${String(100000 + i * 1111).slice(0, 6)}`;
      const skills = tpl.skills.slice(0, 4 + (i % 3));
      const experience = 4 + ((i * 2 + fIdx) % 14);
      const averageRating = Number((4.3 + ((i + fIdx) % 8) * 0.1).toFixed(1));

      await User.create({
        name,
        email,
        phone,
        password: 'MentorConnect@2026',
        role: 'mentor',
        headline,
        company,
        industries: [field],
        skills,
        experience,
        averageRating: Math.min(5.0, averageRating),
        bio: `${headline} at ${company} with ${experience}+ years of hands-on experience in ${field} across Nashik and Maharashtra.`,
        guidance: `Helping students and early-career professionals master ${skills.slice(0, 3).join(', ')} and land roles in ${field}.`,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0F766E&color=ffffff&bold=true`,
        isActive: true,
        onboarding_completed: true,
      });
      createdCount++;
    }
  }

  if (createdCount > 0) {
    console.log(`[seed] Seeded ${createdCount} dummy mentors across ${fields.length} fields.`);
  }
  return createdCount;
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  connectDB()
    .then(() => ensureSeedMentors())
    .then((count) => {
      console.log(`Done. Seeded ${count} mentors.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
