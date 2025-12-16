import { TypeGroupDto } from 'src/consultationRequests/dto/CreateConsultationRequest.dto';

export const CheckListExample: TypeGroupDto[] = [
  {
    typeGroup: 'work routes',
    documentGroups: [
      {
        name: 'Applicants',
        documents: [
          {
            name: 'Passport',
            checked: false,
            options: [
              { id: '1764061983715', name: 'Test 1', checked: false },
              { id: '1764061994038', name: 'Test 2', checked: false },
              { id: '1764061995943', name: 'Test 3', checked: false },
            ],
          },
          {
            name: 'ID card',
            checked: false,
            options: [],
          },
        ],
      },
      {
        name: 'Optional',
        documents: [
          { name: 'Test 1', checked: false, options: [] },
          { name: 'Test 2', checked: false, options: [] },
          {
            name: 'Test 3',
            checked: false,
            options: [
              { id: '1764062009359', name: 'Test 1', checked: false },
              { id: '1764062015227', name: 'Test 2', checked: false },
              { id: '1764062015795', name: 'Test 3', checked: false },
            ],
          },
        ],
      },
    ],
  },
];
