// Icon of a group title in a job's text ("Training & Documentation"), chosen from its words in
// English, French or Khmer. The first line that matches wins, so specific topics come first.
import {
  BadgeCheck, BookOpen, Boxes, BriefcaseBusiness, CalendarDays, ClipboardCheck, Clock, FileText, Gift, Globe, GraduationCap,
  Handshake, HeartHandshake, Languages, Laptop, Lightbulb, Megaphone, MessageCircle, Network, Presentation, ShieldCheck,
  ShoppingCart, Target, Truck, UserSearch, Users, Wallet, Wrench,
} from 'lucide-vue-next'

// Latin words match from the start of a word: "train" finds "Training", not "constraint".
const RULES = [
  [Languages, 'language|langue|english|french|khmer|anglais|français', 'ភាសា'],
  [UserSearch, 'recruit|hiring|human resource|hr|recrutement|ressources humaines', 'ជ្រើសរើស|ធនធានមនុស្ស'],
  [Gift, 'benefit|we offer|what we offer|salary|compensation|avantage|nous offrons|salaire', 'អត្ថប្រយោជន៍|ប្រាក់ខែ'],
  [Boxes, 'asset|inventor|stock|equipment|inventaire|équipement', 'សម្ភារ|សារពើភណ្ឌ|ទ្រព្យសម្បត្តិ'],
  [ShoppingCart, 'procurement|purchas|vendor|supplier|achat|fournisseur', 'លទ្ធកម្ម|ការទិញ'],
  [Wallet, 'budget|financ|account|donation|fundrais|comptab|dons', 'ថវិកា|ហិរញ្ញវត្ថុ|គណនេយ្យ'],
  [Truck, 'logisti|transport|deliver', 'ដឹកជញ្ជូន|ភស្តុភារ'],
  [ShieldCheck, 'safety|safeguard|security|protection|child|sécurité', 'សុវត្ថិភាព|ការពារ'],
  [Network, 'network|server|infrastructure|réseau|serveur', 'បណ្តាញ'],
  [Presentation, 'train|workshop|facilitat|formation|atelier', 'បណ្តុះបណ្តាល|សិក្ខាសាលា'],
  [BookOpen, 'teach|lesson|curricul|classroom|enseign|cours|pédagog', 'បង្រៀន|មេរៀន'],
  [HeartHandshake, 'social|welfare|wellbeing|well-being|counsel|famil|volunteer|bien-être|bénévol', 'សង្គម|គ្រួសារ|ស្ម័គ្រចិត្ត'],
  [ClipboardCheck, 'follow|monitor|evaluat|assess|quality|suivi|évaluation|qualité', 'តាមដាន|វាយតម្លៃ'],
  [GraduationCap, 'educat|qualification|degree|diplom|student|étudiant|diplôme|éducation', 'អប់រំ|សញ្ញាបត្រ|សិស្ស|និស្សិត'],
  [Megaphone, 'market|social media|promot|campaign|content|campagne', 'ផ្សព្វផ្សាយ|ទីផ្សារ'],
  [MessageCircle, 'communicat', 'ទំនាក់ទំនង|ប្រាស្រ័យ'],
  [Handshake, 'partner|stakeholder|relation|network(?:ing)|partenari', 'ដៃគូ|សហការ'],
  [CalendarDays, 'event|planning|schedul|événement|planif', 'ព្រឹត្តិការណ៍|ផែនការ|កាលវិភាគ'],
  [Clock, 'working hour|working time|hours|horaire', 'ម៉ោង'],
  [FileText, 'document|report|admin|record|rapport', 'ឯកសារ|របាយការណ៍|រដ្ឋបាល'],
  [Wrench, 'maintenance|repair|technical support|facilit(?:y|ies)|entretien', 'ថែទាំ|ជួសជុល'],
  [Laptop, 'it|ict|comput|software|web|digital|technolog|technical|develop|informatique|numérique', 'បច្ចេកវិទ្យា|កុំព្យូទ័រ|ឌីជីថល'],
  [Users, 'team|manag|leader|supervis|staff|coordinat|équipe|gestion|encadre', 'ក្រុម|គ្រប់គ្រង|បុគ្គលិក|ដឹកនាំ'],
  [BriefcaseBusiness, 'experience|expérience|career|carrière', 'បទពិសោធន៍'],
  [Lightbulb, 'skill|competenc|abilit|knowledge|innovat|compétence|connaissance', 'ជំនាញ|សមត្ថភាព|ចំណេះដឹង'],
  [Target, 'goal|objective|mission|purpose|objectif', 'គោលដៅ|គោលបំណង|បេសកកម្ម'],
  [Globe, 'travel|field|international|déplacement', 'ធ្វើដំណើរ|អន្តរជាតិ'],
].map(([icon, latin, khmer]) => [
  icon,
  // Short words (it, hr...) must match whole; the others may have any ending.
  new RegExp(`(?<![\\p{L}])(?:${latin.split('|').map((w) => (w.length <= 3 ? `${w}(?![\\p{L}])` : w)).join('|')})|${khmer}`, 'iu'),
])

export function iconForTitle(title) {
  return RULES.find(([, words]) => words.test(title))?.[0] || BadgeCheck
}
