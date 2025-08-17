import 'dotenv/config';
import { ServiceFactory } from './services';
import { Document } from './types';

const sampleDocuments: Document[] = [
  {
    id: 'armenia-geography',
    text: 'Armenia is a mountainous country in the South Caucasus region of Eurasia. Located in Western Asia, it is bordered by Turkey to the west, Georgia to the north, Azerbaijan to the east, and Iran and Azerbaijan\'s exclave of Nakhchivan to the south. Armenia has a rich cultural heritage and is one of the oldest countries in the world.',
    metadata: { source: 'geography', category: 'location' }
  },
  {
    id: 'armenia-history',
    text: 'Armenia has a long and complex history dating back to ancient times. It was the first country to officially adopt Christianity as its state religion in 301 AD. Throughout its history, Armenia has faced numerous challenges including invasions, wars, and periods of foreign rule. The Armenian Genocide of 1915-1923 was a tragic period that resulted in the deaths of over 1.5 million Armenians.',
    metadata: { source: 'history', category: 'religion' }
  },
  {
    id: 'armenia-culture',
    text: 'Armenian culture is rich and diverse, with strong traditions in music, dance, literature, and art. The Armenian language is an Indo-European language with its own unique alphabet created by Mesrop Mashtots in 405 AD. Armenian cuisine is known for its use of fresh herbs, grilled meats, and traditional dishes like dolma, khorovats, and lavash bread.',
    metadata: { source: 'culture', category: 'traditions' }
  },
  {
    id: 'armenia-economy',
    text: 'Armenia\'s economy has been growing steadily since gaining independence from the Soviet Union in 1991. The country has a developing market economy with agriculture, mining, and technology sectors playing important roles. Armenia is known for its IT industry and has become a regional hub for technology companies.',
    metadata: { source: 'economy', category: 'business' }
  },
  {
    id: 'armenia-tourism',
    text: 'Armenia is becoming an increasingly popular tourist destination, known for its ancient monasteries, beautiful landscapes, and rich cultural heritage. Key attractions include the Tatev Monastery, Lake Sevan, Mount Ararat, and the capital city Yerevan with its vibrant culture and history. The country offers unique experiences for history buffs, nature lovers, and cultural enthusiasts.',
    metadata: { source: 'tourism', category: 'travel' }
  },
  {
    id: 'yerevan-capital',
    text: 'Yerevan is the capital and largest city of Armenia, with a population of over 1 million people. Founded in 782 BC, it is one of the oldest continuously inhabited cities in the world. Yerevan is known for its pink tuff stone buildings, the Cascade complex, Republic Square, and the Armenian Genocide Memorial. The city has a vibrant cultural scene with numerous museums, theaters, and restaurants.',
    metadata: { source: 'cities', category: 'capital' }
  },
  {
    id: 'armenia-religion',
    text: 'The Armenian Apostolic Church is the national church of Armenia and plays a central role in Armenian identity and culture. Christianity was adopted as the state religion in 301 AD, making Armenia the first Christian nation. The church has preserved Armenian culture and language throughout centuries of foreign rule and continues to be a unifying force in Armenian society.',
    metadata: { source: 'religion', category: 'church' }
  },
  {
    id: 'armenia-language',
    text: 'The Armenian language belongs to the Indo-European language family and has its own unique alphabet with 39 letters. Created by Mesrop Mashtots in 405 AD, the Armenian alphabet has been crucial in preserving Armenian culture and literature. The language has two main dialects: Eastern Armenian (spoken in Armenia) and Western Armenian (spoken by the diaspora).',
    metadata: { source: 'language', category: 'linguistics' }
  },
  {
    id: 'armenia-cuisine',
    text: 'Armenian cuisine is characterized by its use of fresh herbs, grilled meats, and traditional cooking methods. Popular dishes include khorovats (barbecue), dolma (stuffed grape leaves), lavash (flatbread), and various stews. Armenian food is known for its rich flavors and use of local ingredients like lamb, eggplant, and fresh herbs.',
    metadata: { source: 'cuisine', category: 'food' }
  },
  {
    id: 'armenia-nature',
    text: 'Armenia is known for its diverse and beautiful natural landscapes, from the high mountains of the Caucasus to the fertile valleys and forests. The country is home to Mount Ararat, Lake Sevan (one of the largest high-altitude lakes in the world), and numerous national parks. Armenia\'s biodiversity includes rare species of plants and animals, making it an important ecological region.',
    metadata: { source: 'nature', category: 'environment' }
  }
];

async function seed(): Promise<void> {
  try {
    console.log('Starting seed process');
    
    const serviceFactory = new ServiceFactory();
    await serviceFactory.initialize();
    
    const chunks = sampleDocuments.map(doc => ({
      id: doc.id,
      text: doc.text,
      metadata: doc.metadata
    }));
    
    const embeddings = serviceFactory.getEmbeddings();
    const vectors = await embeddings.embed(chunks.map(chunk => chunk.text));
    
    const chunksWithVectors = chunks.map((chunk, index) => ({
      ...chunk,
      vector: vectors[index]
    }));
    
    await serviceFactory.getVectorStore().addChunks(chunksWithVectors);
    
    const vectorCount = serviceFactory.getVectorStore().getVectorCount();
    
    const testQuery = 'What is Armenia known for?';
    const queryVectors = await embeddings.embed([testQuery]);
    const citations = await serviceFactory.getVectorStore().search(queryVectors[0], 3);
    
    console.log(`Test query: "${testQuery}"`);
    console.log(`Found ${citations.length} relevant citations`);
    
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
}

seed();
