import { db } from './firebase';
import { collection, addDoc, getDocs, query, limit } from 'firebase/firestore';

export const seedDatabase = async () => {
  // Check if already seeded to avoid duplicates
  const leadsRef = collection(db, 'leads');
  const leadSnapshot = await getDocs(query(leadsRef, limit(1)));
  if (!leadSnapshot.empty) {
    console.log('Database already seeded with leads.');
    return;
  }

  const leads = [
    { suburb: 'Soweto', practiceType: 'GP', name: 'Dr. Mpho Mushadu', address: 'Ndofaya Mall Medical Centre, Soweto', services: 'General practice, preventive, curative, rehabilitative', website: 'No', rating: 0, reviewCount: 0, isClaimed: false },
    { suburb: 'Soweto', practiceType: 'Clinic', name: 'Hlanganani Medical Centre / Myclinic Mapetla', address: '2869 Tshithuthune Street, Mapetla Ext 1, Soweto, Johannesburg', phone: '011 980 6121', services: 'Walk-in medical service, primary care', website: 'No', isClaimed: false },
    { suburb: 'Soweto', practiceType: 'Medical centre', name: 'Soweto Healthcare Hub', address: 'Chris Hani Road near Maponya Mall, Soweto', services: 'Primary health care, day hospital, consulting rooms', website: 'Yes', isClaimed: false },
    { suburb: 'Soweto', practiceType: 'Clinic', name: 'First Care Primary Health Care', address: 'Soweto location', services: 'Doctor consulting rooms, comprehensive care', website: 'Yes', isClaimed: false },
    { suburb: 'Soweto', practiceType: 'Doctor booking', name: 'Sr Agnes Nelithindwe Nursing Service', address: 'Chris Hani Road, Soweto', phone: '0119842857', services: 'Nursing service', website: 'Yes', isClaimed: false },
    { suburb: 'Roodepoort', practiceType: 'Dentist', name: 'Dr Natascha Andrews', address: 'Ruimsig, Roodepoort', services: 'Family dental practice, general dentistry', website: 'No', isClaimed: false },
    { suburb: 'Roodepoort', practiceType: 'Dentist', name: 'Erapy Dental Care', address: '340B Ontdekkers Service Rd, Discovery, Roodepoort, 1709', services: 'Crowns, bridges, whitening, fillings, braces, cleaning, surgical extraction', website: 'No', isClaimed: false },
    { suburb: 'Roodepoort', practiceType: 'Dentist', name: 'Myburgh Dental', address: '389 Ontdekkers Rd, Roodepoort 1709', phone: '011 675 2160', services: 'Dental care', website: 'No', isClaimed: false },
    { suburb: 'Krugersdorp', practiceType: 'Clinic', name: 'Central Clinic', address: 'Corner Commissioner Street and Fountain Street, Krugersdorp', phone: '011 951 2205', services: 'Public clinic', website: 'No', isClaimed: false },
    { suburb: 'Krugersdorp', practiceType: 'Clinic', name: 'Jan Maree Clinic', address: 'Corner Flemming and Gould Street, Krugersdorp West', phone: '011 954 1491', services: 'Public clinic', website: 'No', isClaimed: false },
    { suburb: 'Krugersdorp', practiceType: 'Hospital', name: 'Sterkfontein Hospital', address: 'Sterkfontein St, Honingklip 178 IQ, Krugersdorp, 1740', phone: '011 956 6324', services: 'Hospital', website: 'No', isClaimed: false },
    { suburb: 'Krugersdorp', practiceType: 'Hospital', name: 'Krugersdorp Private Hospital', address: '9 Burger St, Krugersdorp, 1739', phone: '011 951 0200', services: 'Private hospital', website: 'No', isClaimed: false },
    { suburb: 'Krugersdorp', practiceType: 'Clinic', name: 'Medi Cross Clinic', address: 'Paardekraal Dr & Luipaard St, Krugersdorp East, Krugersdorp, 1739', phone: '011 950 9000', services: 'Clinic', website: 'No', isClaimed: false },
    { suburb: 'Krugersdorp', practiceType: 'Mental health', name: 'RH Bell Clinic', address: 'Noordheuwel, Krugersdorp', phone: '+27 (0)11 954 1023', services: 'Mental healthcare, depression, bipolar, PTSD, anxiety', website: 'No', isClaimed: false },
    { suburb: 'Krugersdorp', practiceType: 'Medical centre', name: 'Krugersdorp Medical Centre', address: '70 Shannon Street, Noordheuwel, Krugersdorp, 1739', phone: '011 954-1021/2', services: 'General practitioners, procedure room, diabetes, skin specialist', website: 'Yes', isClaimed: false },
    { suburb: 'Kagiso', practiceType: 'Therapist', name: 'Yollandah Holele', address: 'Kagiso, Gauteng', services: 'Clinical psychology, CBT, psychodynamic, trauma counselling', website: 'No', isClaimed: false },
    { suburb: 'Johannesburg', practiceType: 'Clinic', name: 'Myclinic Healthcare Braamfontein / Johannesburg', address: 'Johannesburg / Braamfontein', services: 'Walk-in medical care, GP consultations, chronic care, telehealth', website: 'Yes', isClaimed: false },
    { suburb: 'Johannesburg', practiceType: 'Dental', name: 'Dentists Johannesburg', address: 'Johannesburg', services: 'Dental care for children and adults', website: 'Yes', isClaimed: false },
    { suburb: 'Johannesburg', practiceType: 'Dental', name: 'Family Dental Care', address: 'Johannesburg', services: 'Dentist in Johannesburg', website: 'Yes', isClaimed: false }
  ];

  const products = [
    { platform: 'Azania BOSH', category: 'Booking Services', name: 'GP consultation', priceZAR: 650, type: 'Book online/call out', targetSegment: 'Medical' },
    { platform: 'Azania BOSH', category: 'Booking Services', name: 'Telehealth consultation', priceZAR: 450, type: 'Book online/call out', targetSegment: 'Medical' },
    { platform: 'Azania BOSH', category: 'Booking Services', name: 'Dentist checkup', priceZAR: 450, type: 'Book online/call out', targetSegment: 'Medical' },
    { platform: 'Azania BOSH', category: 'Booking Services', name: 'Physiotherapy session', priceZAR: 700, type: 'Book online/call out', targetSegment: 'Medical' },
    { platform: 'Azania CCC', category: 'Medical Products', name: 'Digital thermometer', priceZAR: 89.99, type: 'Thermometer', availability: 'Stock', targetSegment: 'Medical' },
    { platform: 'Azania CCC', category: 'Medical Products', name: 'Blood pressure monitor', priceZAR: 499.99, type: 'Monitor', availability: 'Stock', targetSegment: 'Medical' },
    { platform: 'Azania CCC', category: 'Medical Products', name: 'Pulse oximeter', priceZAR: 199.99, type: 'Oximeter', availability: 'Stock', targetSegment: 'Medical' },
    { platform: 'Azania CCC', category: 'Daily Essentials', name: 'Maize meal 5kg', priceZAR: 89.99, type: 'Food', availability: 'Stock', targetSegment: 'Essentials' },
    { platform: 'Azania CCC', category: 'Daily Essentials', name: 'Milk 2L', priceZAR: 35.99, type: 'Food', availability: 'Stock', targetSegment: 'Essentials' }
  ];

  for (const lead of leads) {
    await addDoc(collection(db, 'leads'), {
      ...lead,
      createdAt: new Date().toISOString()
    });
  }

  for (const product of products) {
    await addDoc(collection(db, 'products'), product);
  }

  console.log('Seeding complete.');
};
