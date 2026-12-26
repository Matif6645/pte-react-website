// PTE SST BENCHMARK DATASET — V1.0.0
// Original synthetic lectures and controlled student-answer variants.
// INTERNAL experimental rubric, not an official Pearson scoring key.
// All reference scores and error annotations require independent teacher review.
// No network calls, API charges, database writes or changes to student marks.

export const SST_BENCHMARK_VERSION = "1.0.0";

const topics = [
  {
    id: "urban-trees",
    title: "Urban trees",
    referenceText:
      "Urban trees provide benefits that extend beyond decoration. Their leaves intercept sunlight and provide shade, reducing surface temperatures on hot days. Tree roots also absorb some rainwater, which can reduce pressure on drainage systems. A connected network of trees creates shelter for birds and insects. Councils must select species suited to local conditions and maintain them throughout their lives. Where planting is carefully planned, greener streets can become more comfortable for residents.",
    keyPoints: [
      "Trees provide shade and reduce urban temperatures.",
      "Roots absorb rainwater and ease pressure on drains.",
      "Trees support birds and insects.",
      "Councils should select suitable species and maintain them.",
      "Well planned green streets improve comfort for residents.",
    ],
    clean:
      "The lecture explains how urban trees provide shade and reduce temperatures during hot weather. Their roots absorb rainwater and reduce pressure on drainage systems, while connected trees support birds and insects. Councils should choose suitable species and maintain them carefully. With appropriate planning, greener streets can improve the comfort of residents throughout the city.",
    paraphrase:
      "The speaker describes the value of street vegetation. Shaded areas stay cooler, and roots take up rainfall that would otherwise increase the burden on drains. Continuous planting provides habitats for birds and insects. By selecting appropriate trees and providing regular care, local authorities can create more pleasant outdoor environments for people who live in cities.",
    missing:
      "The lecture focuses on the benefits of shade in urban areas. Trees provide protection from direct sunlight during hot weather, making streets cooler than exposed areas. The speaker explains that people living in cities can experience greater comfort when the streets around their homes have more shade, particularly during periods of high temperatures.",
    complex:
      "Although urban trees are often planted for decoration, the lecture explains that their shade lowers temperatures and their roots reduce demand on drainage systems. A network of trees that provides shelter for wildlife can benefit local biodiversity. Councils should select suitable species and maintain them over time so that residents can enjoy more comfortable streets.",
    edits: {
      sva: ["explains", "explain"],
      modal: ["choose", "chooses"],
      spelling: ["rainwater", "rainwatter"],
      vocabulary: ["drainage systems", "drainage furniture"],
    },
    boundary:
      "The lecture explains how urban trees provide shade and reduce temperatures during hot weather. Their roots absorb rainwater and reduce pressure on drainage systems. Trees support wildlife, and careful planning helps local residents enjoy more comfortable streets during summer.",
  },
  {
    id: "sleep-learning",
    title: "Sleep and learning",
    referenceText:
      "The lecture examines the relationship between sleep and learning. During sleep, the brain processes and consolidates information acquired during the day, making it easier to recall later. Insufficient sleep can make sustained attention difficult, reducing the effectiveness of study sessions. A consistent bedtime helps regulate the sleep cycle. Evening routines that limit distractions can make it easier to prepare for rest. Students should therefore organise study around sufficient sleep rather than routinely sacrificing rest to spend more hours reviewing material.",
    keyPoints: [
      "Sleep helps the brain consolidate new information.",
      "Insufficient sleep reduces attention.",
      "A consistent bedtime helps regulate the sleep cycle.",
      "Reducing evening distractions helps prepare for rest.",
      "Students should balance study and sufficient sleep.",
    ],
    clean:
      "The lecture explains that sleep helps the brain consolidate new information and improve recall. Students who sleep poorly often struggle to maintain attention during study. A consistent bedtime regulates the sleep cycle, while limiting evening distractions supports rest. Students should organise their study schedules to allow sufficient sleep instead of sacrificing rest for additional revision.",
    paraphrase:
      "The speaker argues that rest is an important part of effective learning because it supports memory formation. A shortage of sleep makes concentration harder. Going to bed at a regular time and removing distractions in the evening can support healthy sleep routines. Students are encouraged to plan their revision without repeatedly reducing the time available for sleep.",
    missing:
      "The lecture discusses how sleep contributes to learning and memory. Information acquired during the day is processed by the brain while a person sleeps. This process can make material easier to remember later. The speaker also explains that students may struggle to concentrate during study sessions when they have not had enough rest.",
    complex:
      "The lecture explains that information acquired during study can be consolidated during sleep. Students who have not rested adequately may find it difficult to sustain attention, whereas a regular bedtime helps regulate sleep. It is recommended that students reduce distractions before bed and organise their study schedules so that sufficient time remains available for rest.",
    edits: {
      sva: ["helps", "help"],
      modal: ["organise", "organises"],
      spelling: ["attention", "atention"],
      vocabulary: ["maintain", "manufacture"],
    },
    boundary:
      "The lecture explains how sleep helps the brain consolidate memories and supports later recall. It also describes how insufficient rest affects attention during independent study. Regular bedtimes and fewer distractions can help students maintain routines and protect time for sleep.",
  },
  {
    id: "water-saving",
    title: "Household water conservation",
    referenceText:
      "The lecturer discusses ways households can reduce water consumption. Leaking taps waste water even when nobody is using them, so regular inspections and timely repairs are useful. Efficient fixtures reduce the amount of water required for everyday activities. Collecting rainwater can provide a separate supply for suitable outdoor uses. Residents can monitor their bills or meters to understand consumption patterns and identify unusual increases. These measures together can lower demand on shared water supplies while preserving convenient access to water.",
    keyPoints: [
      "Inspecting and repairing leaks reduces waste.",
      "Efficient fixtures lower daily water use.",
      "Collected rainwater can be used outdoors.",
      "Monitoring consumption helps detect unusual increases.",
      "Conservation reduces demand on shared water supplies.",
    ],
    clean:
      "The lecture describes practical methods of conserving household water. Leaking taps waste water, so residents should repair them promptly and install efficient fixtures. Collecting rainwater can provide water for outdoor activities. Monitoring household consumption helps identify unusual increases. Together, these measures reduce demand on shared water supplies without preventing residents from completing their everyday tasks.",
    paraphrase:
      "The speaker outlines several ways to save water at home. Fixing leaks and using equipment that requires less water can reduce unnecessary consumption. Rain collected for gardens provides an alternative outdoor supply. Checking meters or bills allows residents to notice unexpected changes. Combining these actions helps protect community water resources while meeting ordinary household needs.",
    missing:
      "The lecture discusses the importance of identifying and repairing leaking taps. Water can be wasted even when members of a household are not actively using a tap. The speaker also explains that efficient fixtures require less water for everyday tasks, allowing residents to reduce unnecessary consumption simply by changing the equipment they use.",
    complex:
      "Because leaking taps continue wasting water when nobody is using them, the lecture recommends that residents repair leaks and install efficient fixtures. Rainwater collected for outdoor use can replace some household consumption. Regularly monitoring that consumption helps detect unusual increases, and the combination of these measures reduces demand on the supplies shared by the community.",
    edits: {
      sva: ["describes", "describe"],
      modal: ["repair", "repairs"],
      spelling: ["consumption", "consumtion"],
      vocabulary: ["demand", "appetite"],
    },
    boundary:
      "The lecture describes practical methods of conserving household water. Residents should repair leaking taps and install efficient fixtures to reduce unnecessary waste. Collected rainwater can supply gardens. Monitoring consumption helps identify unexpected increases, and these measures together reduce demand on shared water supplies for residents in the local community.",
  },
  {
    id: "public-transport",
    title: "Reliable public transport",
    referenceText:
      "The lecturer examines how cities can make public transport more useful. Frequent and reliable services reduce the time passengers spend waiting and make ordinary journeys easier to plan. Clear information about routes and delays helps people decide when to travel. Accessible vehicles and stops make journeys possible for a wider range of passengers. Connected routes allow travellers to transfer between services conveniently. When these features work together, some people may choose public transport instead of private cars, easing road congestion.",
    keyPoints: [
      "Frequent reliable services reduce waiting time.",
      "Clear route and delay information helps passengers plan.",
      "Accessible vehicles and stops widen access.",
      "Connected routes make transfers easier.",
      "Attractive public transport can reduce car travel and congestion.",
    ],
    clean:
      "The lecture examines how reliable public transport improves travel in cities. Frequent services reduce waiting times, while clear information helps passengers plan journeys. Operators should provide accessible vehicles and stops so more people can travel. Connected routes make transfers easier. These improvements can encourage travellers to use public transport instead of cars, reducing road congestion.",
    paraphrase:
      "The speaker explains that urban travel becomes easier when buses and trains arrive regularly. Passengers benefit from useful information about routes and disruptions, and facilities should accommodate people with different mobility needs. Convenient links between services support smooth transfers. Together these features may persuade more travellers to leave their cars at home, potentially reducing traffic.",
    missing:
      "The lecture discusses how frequent public transport services can improve urban journeys. Passengers spend less time waiting when services arrive regularly, which makes travel easier to plan. The speaker also highlights the usefulness of information about routes and delays because passengers can make more informed choices about when to travel to their destinations.",
    complex:
      "Not only do frequent services reduce waiting times, but clear route and delay information also helps passengers plan journeys. The lecture recommends accessible vehicles and stops for people with different needs. If transport routes are connected effectively, passengers can transfer more easily and may choose public transport rather than private cars, thereby reducing congestion.",
    edits: {
      sva: ["improves", "improve"],
      modal: ["provide", "provides"],
      spelling: ["passengers", "pasengers"],
      vocabulary: ["journeys", "recipes"],
    },
    boundary:
      "The lecture examines how reliable public transport improves travel in cities. Frequent services reduce waiting times, while clear information helps passengers plan journeys. Operators should provide accessible vehicles and clearly marked stops. Connected routes make transfers easier, encouraging travellers to use public transport instead of cars and thereby reducing congestion.",
  },
  {
    id: "food-waste",
    title: "Reducing food waste",
    referenceText:
      "The lecture considers ways to reduce avoidable food waste in households. Planning meals before shopping helps people purchase quantities they are likely to use. Storing food appropriately can preserve its quality, while keeping track of existing supplies can prevent duplicate purchases. Preparing suitable portions and using leftovers can reduce the amount thrown away. These practices save household money and reduce the resources wasted in producing, transporting and disposing of food. The lecturer emphasises that small changes repeated regularly can make a meaningful difference.",
    keyPoints: [
      "Meal planning helps households buy appropriate quantities.",
      "Appropriate storage preserves food quality.",
      "Checking existing supplies prevents duplicate purchases.",
      "Suitable portions and using leftovers reduce waste.",
      "Reducing food waste saves money and resources.",
    ],
    clean:
      "The lecture explains how households can reduce avoidable food waste. Meal planning helps shoppers buy appropriate quantities, while proper storage preserves food quality. Households should check existing supplies before making purchases and prepare suitable portions. Using leftovers also reduces waste. These simple practices save money and reduce the resources required to produce and transport wasted food.",
    paraphrase:
      "The speaker recommends planning meals before shopping so families buy only what they expect to use. Correct storage extends the usefulness of food, and checking cupboards prevents unnecessary repeat purchases. Preparing appropriate servings and eating leftover food can reduce disposal. Such habits protect household budgets and prevent resources from being spent on food that is never consumed.",
    missing:
      "The lecture focuses on the relationship between meal planning and food waste. By thinking ahead about the meals they intend to prepare, households can purchase quantities that are more likely to be used. The speaker also describes proper storage as an important way to preserve food quality and reduce avoidable waste at home.",
    complex:
      "The lecture explains that households can avoid purchasing more food than they need by planning their meals and checking existing supplies. Food that is stored appropriately remains useful for longer. By preparing suitable portions and using leftovers, households can reduce waste, saving both money and the resources involved in food production and transport.",
    edits: {
      sva: ["explains", "explain"],
      modal: ["check", "checks"],
      spelling: ["quantities", "quantites"],
      vocabulary: ["preserves", "translates"],
    },
    boundary:
      "The lecture explains how households can reduce avoidable food waste. Planning meals before shopping helps families purchase appropriate quantities, while storing food correctly preserves its quality. Checking existing supplies prevents duplicate purchases. Households can also prepare suitable portions and use leftovers rather than throwing food away. The lecturer argues that consistent changes in shopping and cooking routines save money and reduce the resources wasted in food production, transport and disposal.",
  },
  {
    id: "museums",
    title: "Accessible museums",
    referenceText:
      "The speaker discusses how museums can welcome a broader audience. Clear labels written in everyday language help visitors understand unfamiliar objects. Audio descriptions offer another way to access information, particularly for visitors who cannot easily read displays. Accessible entrances and paths make it easier to move through exhibitions. Community consultation helps museums learn what local visitors need. These measures promote participation and allow a wider range of people to benefit from cultural and educational experiences.",
    keyPoints: [
      "Clear labels help visitors understand exhibits.",
      "Audio descriptions offer alternative access to information.",
      "Accessible entrances and paths support movement.",
      "Community consultation identifies visitor needs.",
      "Accessibility widens participation in cultural education.",
    ],
    clean:
      "The lecture explains how museums can welcome a wider range of visitors. Clear labels help people understand unfamiliar exhibits, while audio descriptions offer alternative access to information. Museums should provide accessible entrances and paths. Consultation with local communities helps institutions understand visitor needs. Together, these measures encourage participation in cultural and educational experiences.",
    paraphrase:
      "The speaker argues that museums should make their collections more accessible. Simple written explanations and spoken descriptions provide different ways to understand objects. Entrances and routes through exhibitions should accommodate visitors with different mobility needs. Asking local communities about their experiences helps museums identify barriers, enabling more people to take part in cultural learning.",
    missing:
      "The lecture explains that labels are an important part of visiting a museum. Clear explanations written in everyday language make unfamiliar objects easier for visitors to understand. The speaker also discusses audio descriptions, which offer another way to receive information about exhibits when written material is difficult for some visitors to access.",
    complex:
      "The lecture examines the importance of museums being accessible to visitors with different needs. Exhibits that have clear labels and audio descriptions offer several ways to access information, while accessible entrances and paths support movement. The speaker recommends consulting local communities so that educational and cultural experiences can be enjoyed by a wider audience.",
    edits: {
      sva: ["explains", "explain"],
      modal: ["provide", "provides"],
      spelling: ["participation", "partcipation"],
      vocabulary: ["unfamiliar exhibits", "unfamiliar expenses"],
    },
    boundary:
      "The lecture explains how museums can welcome a wider range of visitors. Clear labels help people understand unfamiliar exhibits. Audio descriptions provide an alternative source of information for people who find written displays difficult to access. Museums should provide accessible entrances and paths and consult local communities about their needs. These changes encourage more people to participate in valuable educational and cultural experiences that might otherwise be very difficult to access.",
  },
  {
    id: "coastal-dunes",
    title: "Protecting coastal dunes",
    referenceText:
      "The lecturer explains the importance of coastal dunes. Dunes form barriers that can help protect inland areas from wind and storm waves. Native plants stabilise sand through their root systems and provide habitat for small animals. Repeated walking across fragile vegetation can damage plants and increase erosion. Designated paths allow people to reach beaches while limiting disturbance. Local monitoring helps guide restoration efforts, so both natural coastal processes and public access can be maintained.",
    keyPoints: [
      "Dunes help protect inland areas from storms and wind.",
      "Native plants stabilise sand and provide habitat.",
      "Walking over fragile plants increases erosion.",
      "Designated paths reduce disturbance while allowing access.",
      "Monitoring guides restoration and helps maintain dunes.",
    ],
    clean:
      "The lecture explains that coastal dunes protect inland areas from wind and storm waves. Native plants stabilise sand and provide habitat, while repeated walking over fragile vegetation increases erosion. Visitors should use designated paths to limit disturbance. Local monitoring helps guide restoration, allowing communities to maintain natural coastal processes while preserving public access to beaches.",
    paraphrase:
      "The speaker describes dunes as natural coastal barriers that help shield inland areas. Vegetation holds sand in place and shelters wildlife, but foot traffic can destroy plants and cause erosion. Marked routes give beach visitors access without unnecessary damage. Observing how dunes change over time allows communities to identify where restoration is needed.",
    missing:
      "The lecture describes coastal dunes as important natural barriers. Their position near the sea allows them to help protect inland areas from wind and storm waves. The speaker also explains that native plant roots help hold sand in place, and these plants create suitable habitats for some small animals living along the coast.",
    complex:
      "Although coastal dunes appear to be simple accumulations of sand, the lecture explains that they protect inland areas from wind and storm waves. Native plants stabilise dunes and support wildlife, but repeated trampling increases erosion. By providing designated paths and monitoring changes, communities can protect fragile vegetation, guide restoration and maintain access to beaches.",
    edits: {
      sva: ["explains", "explain"],
      modal: ["use", "uses"],
      spelling: ["erosion", "erossion"],
      vocabulary: ["restoration", "restaurant"],
    },
    boundary:
      "The lecture explains that coastal dunes protect inland areas from wind and storm waves. Native vegetation stabilises sand through its roots and also provides habitat for small animals. However, visitors who repeatedly walk across fragile plants can damage them and increase erosion. Designated paths offer an alternative way for people to reach the beach while reducing disturbance to the surrounding vegetation. The speaker emphasises the importance of regular local monitoring because careful observations of changes in dune condition can help communities decide where restoration is needed. Together, these measures support natural coastal processes while preserving convenient public access to beaches.",
  },
  {
    id: "libraries",
    title: "Community libraries",
    referenceText:
      "The lecture explores the changing role of community libraries. Lending books provides access to reading material without requiring individuals to purchase every title. Quiet spaces give people opportunities to study outside their homes. Digital facilities allow users to access information and practise computer skills. Workshops bring people together to learn and share ideas. By offering these services according to local needs, libraries can improve access to education and help build connections within neighbourhoods.",
    keyPoints: [
      "Book lending provides affordable access to reading.",
      "Quiet spaces support study outside the home.",
      "Digital facilities support information access and computer skills.",
      "Workshops offer shared learning opportunities.",
      "Libraries support education and community connections.",
    ],
    clean:
      "The lecture explains how community libraries support education and social connections. Lending services provide access to books without requiring individual purchases, while quiet spaces support study. Libraries should offer digital facilities for accessing information and developing computer skills. Workshops bring people together to learn, helping libraries address local needs and strengthen connections within their neighbourhoods.",
    paraphrase:
      "The speaker describes libraries as more than places to borrow books. Free access to reading material and quiet study areas supports learning outside the home. Technology facilities help people find information and develop computing abilities. Shared workshops encourage residents to exchange ideas. By adapting services to their communities, libraries support education and stronger social relationships.",
    missing:
      "The lecture explains the role of book lending in a community library. People can read a wide range of material without purchasing each title themselves, making reading easier to access. The speaker also mentions the value of quiet study spaces, which give residents a place to concentrate on learning when home is not suitable.",
    complex:
      "By offering books that can be borrowed rather than purchased, libraries provide affordable access to reading. The lecture also explains that quiet study spaces and digital facilities support learning and computer skills. Workshops in which residents share ideas can strengthen connections, especially when libraries organise their services in response to the needs of the community.",
    edits: {
      sva: ["explains", "explain"],
      modal: ["offer", "offers"],
      spelling: ["education", "educatoin"],
      vocabulary: ["developing", "cooking"],
    },
    boundary:
      "The lecture explains how community libraries support education and social connections. Lending books allows people to read material without buying every title individually, while quiet spaces offer a place to study away from home. Digital facilities give local residents additional opportunities to access information and practise basic computer skills that may be useful in daily life. Workshops provide opportunities for people to learn in groups and exchange ideas with others. The lecturer emphasises that libraries can respond to local needs by adapting their services to the community. Together, these activities improve access to education and help strengthen social connections within neighbourhoods.",
  },
  {
    id: "school-gardens",
    title: "School gardens",
    referenceText:
      "The lecture examines how gardens can support learning in schools. Growing plants allows students to observe biological processes directly, rather than relying entirely on textbooks. Measuring growth introduces practical applications of mathematics. Shared gardening tasks provide opportunities to cooperate and take responsibility. Teachers can connect these activities to classroom lessons to strengthen understanding. For a garden to remain useful, schools need to plan maintenance, especially during holidays. The resulting learning environment can make abstract concepts easier to understand.",
    keyPoints: [
      "Gardens allow direct observation of biological processes.",
      "Measuring plant growth provides practical mathematics.",
      "Shared tasks develop cooperation and responsibility.",
      "Teachers connect gardening to classroom lessons.",
      "Maintenance planning keeps the garden useful.",
    ],
    clean:
      "The lecture explains how school gardens provide practical learning opportunities. Growing plants allows students to observe biological processes, while measuring growth introduces mathematics. Shared gardening tasks encourage cooperation and responsibility. Teachers should connect these activities to classroom lessons, and schools need to plan maintenance during holidays so that gardens remain useful learning environments.",
    paraphrase:
      "The speaker describes gardens as outdoor classrooms where students can observe plant development and apply mathematics by recording measurements. Working together on gardening projects encourages cooperation and responsibility. Teachers can use these experiences to reinforce concepts taught indoors. Planning ongoing care, particularly during school breaks, ensures the garden continues to support learning.",
    missing:
      "The lecture describes how students can learn about biology by growing plants in a school garden. Rather than relying entirely on written material, they can observe changes as plants develop over time. The speaker also explains that recording measurements of plant growth gives students opportunities to apply mathematical skills in a practical setting.",
    complex:
      "The lecture explains that a garden in which students grow plants can support both biology and mathematics through observation and measurement. Shared tasks encourage students to cooperate and accept responsibility. Teachers should connect practical activities with classroom concepts, while school staff organise ongoing maintenance so the garden remains available for learning even after holidays.",
    edits: {
      sva: ["explains", "explain"],
      modal: ["connect", "connects"],
      spelling: ["responsibility", "responsibilty"],
      vocabulary: ["observe", "consume"],
    },
    boundary:
      "The lecture explains how school gardens help students observe biological processes directly and apply mathematics by measuring plant growth. Shared tasks also encourage cooperation and responsibility, supporting practical learning outside the classroom.",
  },
  {
    id: "repair-workshops",
    title: "Community repair workshops",
    referenceText:
      "The speaker explores community workshops where people learn to repair everyday objects. Extending the life of usable items reduces unnecessary purchases and can reduce waste. Volunteers demonstrate safe, basic repair techniques and help participants develop confidence. Sharing tools allows residents to access equipment they may not own. The workshops also create opportunities for people to exchange knowledge and meet neighbours. Organisers should establish clear safety procedures and match activities to participants' experience so that learning remains accessible and appropriate.",
    keyPoints: [
      "Repairing items reduces unnecessary purchases and waste.",
      "Volunteers teach basic repair techniques and build confidence.",
      "Sharing tools improves access to equipment.",
      "Workshops encourage knowledge exchange and social connections.",
      "Organisers should plan safe, appropriate activities.",
    ],
    clean:
      "The lecture explains how community repair workshops help residents extend the life of everyday objects, reducing waste and unnecessary purchases. Volunteers demonstrate basic repair techniques and build confidence, while shared tools improve access to equipment. Workshops encourage knowledge exchange and social connections. Organisers should establish clear safety procedures and select activities appropriate to participant experience.",
    paraphrase:
      "The speaker describes repair sessions where neighbours learn to keep useful objects in service rather than replace them. Experienced volunteers teach simple techniques and help newcomers gain confidence. Participants benefit from shared equipment and opportunities to exchange knowledge. Clear safety guidance and activities suited to different experience levels make these community workshops more accessible.",
    missing:
      "The lecture describes community workshops that encourage residents to repair everyday objects. Keeping usable items in service for longer helps reduce the amount of waste produced and avoids unnecessary purchases. The speaker also explains that volunteers demonstrate basic repair techniques, allowing participants to develop greater confidence when attempting simple repairs in a supported setting.",
    complex:
      "By extending the life of everyday objects, community repair workshops reduce waste and unnecessary purchases. The lecture explains that volunteers who demonstrate basic techniques help participants build confidence, while shared tools improve access. Knowledge exchange and social connections are encouraged, provided organisers establish safety procedures and select activities suited to the experience of participants.",
    edits: {
      sva: ["explains", "explain"],
      modal: ["establish", "establishes"],
      spelling: ["confidence", "confidance"],
      vocabulary: ["confidence", "conscience"],
    },
    boundary:
      "The lecture explains how community repair workshops help residents extend the life of everyday objects, thereby reducing unnecessary purchases and waste. Volunteers demonstrate basic repair techniques and help participants develop confidence. Shared tools improve access to equipment that some residents may not own. Participants can also exchange knowledge, meet neighbours and develop social connections. The speaker recommends clear safety procedures and activities suited to different experience levels so that everyone can learn in an appropriate environment.",
  },
];

// Each group contains 10 cases. Boundary counts are intentionally varied.
const BOUNDARY_COUNTS = [39, 40, 49, 50, 70, 71, 100, 101, 32, 76];
const GROUPS = [
  "correct_english",
  "subject_verb_agreement",
  "modal_verbs",
  "spelling",
  "vocabulary",
  "mixed_grammar",
  "missing_content",
  "accurate_paraphrase",
  "word_count_boundary",
  "complex_english",
];

function wordCount(text) {
  return text.trim().split(/\s+/u).filter(Boolean).length;
}

function formScore(count) {
  if (count < 40 || count > 100) return 0;
  if (count >= 50 && count <= 70) return 2;
  return 1;
}

// Replace an exact unique whole-word/phrase occurrence; record its final offset.
// All expected offsets refer to the student's incorrect answer, not the clean text.
function applyEdits(clean, specs) {
  let text = clean;
  const errors = [];
  for (const {
    from,
    to,
    category,
    grammarCategory = null,
    ruleId = null,
  } of specs) {
    const start = text.indexOf(from);
    if (start < 0 || text.indexOf(from, start + from.length) !== -1) {
      throw new Error("Non-unique or missing edit anchor: " + from);
    }
    const before = text[start - 1] || "";
    const after = text[start + from.length] || "";
    if (/[\p{L}\p{N}]/u.test(before) || /[\p{L}\p{N}]/u.test(after)) {
      throw new Error("Partial-word edit: " + from);
    }
    const delta = to.length - from.length;
    for (const error of errors) {
      if (start < error.endOffset && start + from.length > error.offset) {
        throw new Error("Overlapping benchmark edits");
      }
      if (error.offset >= start + from.length) {
        error.offset += delta;
        error.endOffset += delta;
      }
    }
    text = text.slice(0, start) + to + text.slice(start + from.length);
    errors.push({
      original: to,
      correction: from,
      acceptableCorrections: [from],
      category,
      grammarCategory,
      ruleId,
      offset: start,
      endOffset: start + to.length,
      teacherVerified: false,
    });
  }
  return {
    studentAnswer: text,
    expectedErrors: errors.sort((a, b) => a.offset - b.offset),
  };
}

function spec(pair, category, grammarCategory = null, ruleId = null) {
  return { from: pair[0], to: pair[1], category, grammarCategory, ruleId };
}

function draftScores(studentAnswer, overrides = {}) {
  const count = wordCount(studentAnswer);
  const scores = {
    content: 4,
    grammar: 2,
    vocabulary: 2,
    spelling: 2,
    ...overrides,
    form: formScore(count),
  };
  const rawScore = Object.values(scores).reduce((sum, value) => sum + value, 0);
  const zeroScoreReasons = [
    ...(scores.form === 0 ? ["invalid_form"] : []),
    ...(scores.content === 0 ? ["invalid_content"] : []),
  ];
  return {
    ...scores,
    rawScore,
    finalScore: zeroScoreReasons.length ? 0 : rawScore,
    maximumScore: 12,
    zeroScoreReasons,
  };
}

function buildCase(
  topic,
  group,
  answer,
  expectedErrors = [],
  scores = {},
  extra = {},
) {
  const groupNumber = GROUPS.indexOf(group) + 1;
  const topicNumber = topics.indexOf(topic) + 1;
  return {
    id:
      "SST-B" +
      String(groupNumber).padStart(2, "0") +
      "-" +
      String(topicNumber).padStart(2, "0"),
    topicId: topic.id,
    title: topic.title,
    category: group,
    difficulty: ["mixed_grammar", "complex_english"].includes(group)
      ? "hard"
      : ["correct_english", "word_count_boundary"].includes(group)
        ? "easy"
        : "medium",
    // Hold out complete lecture families instead of random near-duplicate answers.
    split: topicNumber <= 8 ? "development" : "holdout",
    referenceText: topic.referenceText,
    keyPoints: [...topic.keyPoints],
    studentAnswer: answer,
    wordCount: wordCount(answer),
    expectedErrors,
    expectedScores: draftScores(answer, scores),
    teacherVerified: false,
    scoreReferenceStatus: "synthetic_draft_unverified",
    affectsOriginalScore: false,
    ...extra,
  };
}

function casesForTopic(topic, index) {
  const sva = spec(
    topic.edits.sva,
    "grammar",
    "subject_verb_agreement",
    "PTE_SVA_001",
  );
  const modal = spec(
    topic.edits.modal,
    "grammar",
    "modal_verb",
    "PTE_MODAL_001",
  );
  const spelling = spec(topic.edits.spelling, "spelling");
  const vocabulary = spec(topic.edits.vocabulary, "vocabulary");
  const one = (group, edits, scores) => {
    const { studentAnswer, expectedErrors } = applyEdits(topic.clean, edits);
    return buildCase(topic, group, studentAnswer, expectedErrors, scores);
  };
  if (wordCount(topic.boundary) !== BOUNDARY_COUNTS[index]) {
    throw new Error(
      topic.id +
        " boundary word count: expected " +
        BOUNDARY_COUNTS[index] +
        ", got " +
        wordCount(topic.boundary),
    );
  }
  // Content grades are deliberately provisional. Missing-content cases cover
  // approximately the first two key points; clean cases aim to cover all five.
  return [
    buildCase(topic, "correct_english", topic.clean),
    one("subject_verb_agreement", [sva], { grammar: 1 }),
    one("modal_verbs", [modal], { grammar: 1 }),
    one("spelling", [spelling], { spelling: 1 }),
    one("vocabulary", [vocabulary], { vocabulary: 1 }),
    one("mixed_grammar", [sva, modal, spelling], { grammar: 1, spelling: 1 }),
    buildCase(
      topic,
      "missing_content",
      topic.missing,
      [],
      { content: 2 },
      {
        expectedCoveredPointIndexes: [0, 1],
        expectedMissingPointIndexes: [2, 3, 4],
      },
    ),
    buildCase(topic, "accurate_paraphrase", topic.paraphrase),
    buildCase(
      topic,
      "word_count_boundary",
      topic.boundary,
      [],
      { content: index === 0 || index === 1 ? 3 : index === 8 ? 2 : 4 },
      { expectedWordCount: BOUNDARY_COUNTS[index] },
    ),
    buildCase(topic, "complex_english", topic.complex),
  ];
}

export const SST_BENCHMARK_DATASET = topics
  .flatMap(casesForTopic)
  .sort((a, b) => a.id.localeCompare(b.id));
export const sstBenchmarkDataset = SST_BENCHMARK_DATASET;
export default SST_BENCHMARK_DATASET;

export function validateSSTBenchmarkDataset(dataset = SST_BENCHMARK_DATASET) {
  if (!Array.isArray(dataset)) throw new Error("Expected benchmark array");
  const ids = new Set();
  const counts = Object.fromEntries(GROUPS.map((group) => [group, 0]));
  const splitCounts = { development: 0, holdout: 0 };
  for (const item of dataset) {
    if (ids.has(item.id)) throw new Error("Duplicate ID: " + item.id);
    ids.add(item.id);
    if (!Object.hasOwn(counts, item.category))
      throw new Error("Unknown category");
    counts[item.category]++;
    if (!Object.hasOwn(splitCounts, item.split))
      throw new Error("Unknown split");
    splitCounts[item.split]++;
    if (item.wordCount !== wordCount(item.studentAnswer))
      throw new Error("Incorrect count: " + item.id);
    if (
      item.expectedWordCount !== undefined &&
      item.wordCount !== item.expectedWordCount
    ) {
      throw new Error("Boundary mismatch: " + item.id);
    }
    if (item.expectedScores.form !== formScore(item.wordCount))
      throw new Error("Form mismatch: " + item.id);
    for (const [key, max] of Object.entries({
      content: 4,
      grammar: 2,
      vocabulary: 2,
      spelling: 2,
      form: 2,
    })) {
      const mark = item.expectedScores[key];
      if (!Number.isInteger(mark) || mark < 0 || mark > max)
        throw new Error("Invalid mark: " + item.id);
    }
    const raw = ["content", "grammar", "vocabulary", "spelling", "form"].reduce(
      (sum, key) => sum + item.expectedScores[key],
      0,
    );
    const final =
      item.expectedScores.form === 0 || item.expectedScores.content === 0
        ? 0
        : raw;
    if (
      item.expectedScores.rawScore !== raw ||
      item.expectedScores.finalScore !== final
    )
      throw new Error("Score total mismatch: " + item.id);
    if (item.teacherVerified !== false || item.affectsOriginalScore !== false)
      throw new Error("Unsafe benchmark status: " + item.id);
    if (
      item.category !== "word_count_boundary" &&
      item.expectedScores.form !== 2
    )
      throw new Error("Non-boundary case outside ideal form: " + item.id);
    let previousEnd = 0;
    for (const error of item.expectedErrors) {
      if (
        error.offset < previousEnd ||
        error.endOffset !== error.offset + error.original.length ||
        item.studentAnswer.slice(error.offset, error.endOffset) !==
          error.original ||
        error.original === error.correction
      ) {
        throw new Error("Incorrect correction offset: " + item.id);
      }
      previousEnd = error.endOffset;
    }
  }
  if (dataset.length !== 100 || Object.values(counts).some((n) => n !== 10))
    throw new Error("Expected 100 cases, 10 per group");
  if (splitCounts.development !== 80 || splitCounts.holdout !== 20)
    throw new Error("Unexpected split");
  return {
    success: true,
    version: SST_BENCHMARK_VERSION,
    totalCases: dataset.length,
    categoryCounts: counts,
    splitCounts,
    expectedCorrections: dataset.reduce(
      (sum, item) => sum + item.expectedErrors.length,
      0,
    ),
    teacherVerifiedCases: dataset.filter((item) => item.teacherVerified).length,
    affectsOriginalScore: false,
  };
}
