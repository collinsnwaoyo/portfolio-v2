import type { Block } from '../../content/caseStudies';
import Opener from './blocks/Opener';
import MetaRow from './blocks/MetaRow';
import Prose from './blocks/Prose';
import PullQuote from './blocks/PullQuote';
import StatRow from './blocks/StatRow';
import EvolutionStrip from './blocks/EvolutionStrip';
import Timeline from './blocks/Timeline';
import Stepper from './blocks/Stepper';
import Split from './blocks/Split';
import ThreeColumn from './blocks/ThreeColumn';
import TableBlockView from './blocks/TableBlock';
import Cards from './blocks/Cards';
import Gallery from './blocks/Gallery';
import BeforeAfter from './blocks/BeforeAfter';
import ArrivalTimeline from './blocks/ArrivalTimeline/ArrivalTimeline';
import FlipCards from './blocks/FlipCards/FlipCards';
import TallScroll from './blocks/TallScroll';
import Signature from './blocks/Signature';
import MyRole from './blocks/MyRole';
import Reflection from './blocks/Reflection';
import BrandSpecimen from './blocks/BrandSpecimen/BrandSpecimen';

// One switch, one place: every case page renders the same way, from the
// same ordered `blocks` array (content/caseStudies.ts) — no two cases
// read alike because the data picks different blocks, not because the
// page itself branches per case.
export default function BlockRenderer({ block }: { block: Block }) {
  switch (block.type) {
    case 'opener':
      return <Opener block={block} />;
    case 'metaRow':
      return <MetaRow block={block} />;
    case 'prose':
      return <Prose block={block} />;
    case 'pullQuote':
      return <PullQuote block={block} />;
    case 'statRow':
      return <StatRow block={block} />;
    case 'evolutionStrip':
      return <EvolutionStrip block={block} />;
    case 'timeline':
      return <Timeline block={block} />;
    case 'stepper':
      return <Stepper block={block} />;
    case 'split':
      return <Split block={block} />;
    case 'threeColumn':
      return <ThreeColumn block={block} />;
    case 'table':
      return <TableBlockView block={block} />;
    case 'cards':
      return <Cards block={block} />;
    case 'gallery':
      return <Gallery block={block} />;
    case 'flipCards':
      return <FlipCards block={block} />;
    case 'arrivalTimeline':
      return <ArrivalTimeline block={block} />;
    case 'beforeAfter':
      return <BeforeAfter block={block} />;
    case 'tallScroll':
      return <TallScroll block={block} />;
    case 'signature':
      return <Signature block={block} />;
    case 'myRole':
      return <MyRole block={block} />;
    case 'reflection':
      return <Reflection block={block} />;
    case 'brandSpecimen':
      return <BrandSpecimen block={block} />;
    default:
      return null;
  }
}
