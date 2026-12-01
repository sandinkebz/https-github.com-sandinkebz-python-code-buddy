import React from 'react';

export interface VendorSchemaProps {
  id: string;
  name: string;
  type: 'store' | 'medical' | 'service';
  description: string;
  url: string;
  logo: string;
  image: string;
  telephone: string;
  email: string;
  address: {
    streetAddress: string;
    addressLocality: string; // e.g., 'Soweto', 'Roodepoort'
    addressRegion: string;   // 'Gauteng'
    postalCode: string;
    addressCountry: string;  // 'ZA'
  };
  geo: {
    latitude: number;
    longitude: number;
  };
  openingHours: string[];    // e.g., ['Mo-Fr 08:00-17:00', 'Sa 08:00-13:00']
  priceRange?: string;       // e.g., 'R' or '$$'
  medicalSpecialities?: string[]; // For AZANIA DG / BOSH practices
}

export const VendorDynamicSchema: React.FC<{ data: VendorSchemaProps }> = ({ data }) => {
  // Map internal vendor type to official schema.org entity types
  const getSchemaType = (type: VendorSchemaProps['type']) => {
    switch (type) {
      case 'medical':
        return ['LocalBusiness', 'MedicalBusiness', 'MedicalClinic'];
      case 'store':
        return ['LocalBusiness', 'Store'];
      default:
        return ['LocalBusiness', 'ProfessionalService'];
    }
  };

  const schemaPayload = {
    '@context': 'https://schema.org',
    '@type': getSchemaType(data.type),
    '@id': `${data.url}#identity`,
    name: data.name,
    description: data.description,
    url: data.url,
    logo: data.logo,
    image: data.image,
    telephone: data.telephone,
    email: data.email,
    priceRange: data.priceRange || '$$',
    address: {
      '@type': 'PostalAddress',
      streetAddress: data.address.streetAddress,
      addressLocality: data.address.addressLocality,
      addressRegion: data.address.addressRegion,
      postalCode: data.address.postalCode,
      addressCountry: data.address.addressCountry,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: data.geo.latitude,
      longitude: data.geo.longitude,
    },
    openingHoursSpecification: data.openingHours.map((hours) => {
      const [days, time] = hours.split(' ');
      const [opens, closes] = time ? time.split('-') : ['08:00', '17:00'];
      return {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: days,
        opens,
        closes,
      };
    }),
    // Platform Association Linking to FAM HUB
    parentOrganization: {
      '@type': 'Organization',
      name: 'FAM HUB (Forever Active Market)',
      url: 'https://famhub.africa',
    },
    // AZANIA DG Medical Specific Schema Extensions
    ...(data.type === 'medical' && {
      medicalSpecialty: data.medicalSpecialities || ['GeneralPractice'],
      availableService: {
        '@type': 'MedicalProcedure',
        name: 'Medical Aid Consultation & Billing',
      },
    }),
    // Action trigger allowing direct ordering/booking from Google Search
    potentialAction: {
      '@type': data.type === 'medical' ? 'ReserveAction' : 'OrderAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${data.url}?action=direct_checkout`,
        inLanguage: 'en-ZA',
        actionPlatform: [
          'http://schema.org/DesktopWebPlatform',
          'http://schema.org/MobileWebPlatform',
        ],
      },
      result: {
        '@type': data.type === 'medical' ? 'MedicalReservation' : 'Order',
      },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaPayload, null, 2) }}
    />
  );
};
