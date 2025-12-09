import BuildCustomUnitForm from './build-custom-unit-form';
import CreateUnitProcessor from './create-unit-processor';
import CustomUnitListing from './custom-unit-listing';

export default function AdminPage() {
  return (
    <div>
      <div className="mx-auto grid w-full max-w-6xl gap-2">
        <h1 className="text-3xl font-semibold font-headline">Admin Dashboard</h1>
      </div>
      <div className="mx-auto grid w-full max-w-6xl items-start gap-6 md:grid-cols-[180px_1fr] lg:grid-cols-[250px_1fr]">
        <nav className="grid gap-4 text-sm text-muted-foreground">
          <span className="font-semibold text-primary">Unit Management</span>
        </nav>
        <div className="grid gap-6">
          <BuildCustomUnitForm />
          <CreateUnitProcessor />
          <CustomUnitListing />
        </div>
      </div>
    </div>
  );
}
