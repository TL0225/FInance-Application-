import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { Textarea } from "./ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "./ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Calendar as CalendarComponent } from "./ui/calendar";
import { toast } from "sonner";
import { 
  Plus,
  Upload,
  X,
  FileText,
  Calendar,
  User,
  DollarSign,
  Edit,
  Trash2,
  Check,
  AlertCircle
} from "lucide-react";
import { format } from "date-fns";
import { Due, DueFile } from "../types";

interface DuesSectionProps {
  dues: Due[];
  dueFiles: DueFile[];
  addDue: (due: Omit<Due, "id" | "createdDate" | "attachments">) => void;
  updateDue: (dueId: string, updatedDue: Partial<Due>) => void;
  deleteDue: (dueId: string) => void;
  addDueFile: (file: Omit<DueFile, "id" | "uploadDate">) => void;
  deleteDueFile: (fileId: string) => void;
}

export function DuesSection({ 
  dues, 
  dueFiles, 
  addDue, 
  updateDue, 
  deleteDue, 
  addDueFile, 
  deleteDueFile 
}: DuesSectionProps) {
  const [showAddDue, setShowAddDue] = useState(false);
  const [editingDue, setEditingDue] = useState<Due | null>(null);
  const [newDue, setNewDue] = useState({
    personName: "",
    amount: 0,
    whatFor: "",
    notes: "",
    date: format(new Date(), "yyyy-MM-dd"),
    isPaid: false,
    dueDate: ""
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDueDatePicker, setShowDueDatePicker] = useState(false);

  // Amount formatting functions
  const formatAmountDisplay = (amount: number) => {
    return `$${amount.toLocaleString()}`;
  };

  const formatAmountInput = (value: string) => {
    // Remove all non-numeric characters except decimal point
    const numericValue = value.replace(/[^0-9.]/g, '');
    const parsedValue = parseFloat(numericValue);
    
    if (isNaN(parsedValue)) return '';
    
    // Format with dollar sign and commas
    return `$${parsedValue.toLocaleString()}`;
  };

  const parseAmountInput = (value: string) => {
    // Remove dollar sign and commas to get numeric value
    const numericValue = value.replace(/[$,]/g, '');
    return parseFloat(numericValue) || 0;
  };

  const handleFileUpload = (files: File[]) => {
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddDue = async () => {
    if (!newDue.personName || !newDue.whatFor) {
      toast.error("Please fill in required fields");
      return;
    }

    try {
      // Create the due first
      addDue({
        personName: newDue.personName,
        amount: newDue.amount,
        whatFor: newDue.whatFor,
        notes: newDue.notes,
        date: newDue.date,
        isPaid: newDue.isPaid,
        dueDate: newDue.dueDate || undefined
      });

      // Process files if any
      if (selectedFiles.length > 0) {
        const dueId = Date.now().toString(); // This would be the ID generated for the due
        
        for (const file of selectedFiles) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const content = e.target?.result as string;
            addDueFile({
              dueId: dueId,
              name: file.name,
              type: file.type.includes('pdf') ? 'pdf' : 
                    file.type.includes('png') ? 'png' : 
                    file.type.includes('jpg') || file.type.includes('jpeg') ? 'jpg' : 'png',
              size: file.size,
              content: content.split(',')[1] // Remove data:image/png;base64, prefix
            });
          };
          reader.readAsDataURL(file);
        }
      }

      // Reset form
      setNewDue({
        personName: "",
        amount: 0,
        whatFor: "",
        notes: "",
        date: format(new Date(), "yyyy-MM-dd"),
        isPaid: false,
        dueDate: ""
      });
      setSelectedFiles([]);
      setShowAddDue(false);
      
      toast.success("Due added successfully");
    } catch (error) {
      toast.error("Failed to add due");
    }
  };

  const handleEditDue = (due: Due) => {
    setEditingDue(due);
    setNewDue({
      personName: due.personName,
      amount: due.amount,
      whatFor: due.whatFor,
      notes: due.notes || "",
      date: due.date,
      isPaid: due.isPaid,
      dueDate: due.dueDate || ""
    });
    setShowAddDue(true);
  };

  const handleUpdateDue = async () => {
    if (!editingDue) return;
    
    if (!newDue.personName || !newDue.whatFor) {
      toast.error("Please fill in required fields");
      return;
    }

    try {
      updateDue(editingDue.id, {
        personName: newDue.personName,
        amount: newDue.amount,
        whatFor: newDue.whatFor,
        notes: newDue.notes,
        date: newDue.date,
        isPaid: newDue.isPaid,
        dueDate: newDue.dueDate || undefined
      });

      // Reset form
      setNewDue({
        personName: "",
        amount: 0,
        whatFor: "",
        notes: "",
        date: format(new Date(), "yyyy-MM-dd"),
        isPaid: false,
        dueDate: ""
      });
      setEditingDue(null);
      setShowAddDue(false);
      
      toast.success("Due updated successfully");
    } catch (error) {
      toast.error("Failed to update due");
    }
  };

  const handleMarkAsPaid = (dueId: string) => {
    updateDue(dueId, { isPaid: true });
    toast.success("Due marked as paid");
  };

  const handleDeleteDue = (dueId: string) => {
    deleteDue(dueId);
    toast.success("Due deleted successfully");
  };

  const totalUnpaidDues = dues
    .filter(due => !due.isPaid)
    .reduce((sum, due) => sum + due.amount, 0);

  const getDueFilesForDue = (dueId: string) => {
    return dueFiles.filter(file => file.dueId === dueId);
  };

  return (
    <Card className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-orange-200 dark:border-orange-800">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
              <AlertCircle className="w-4 h-4 text-white" />
            </div>
            <span className="text-orange-700 dark:text-orange-300">Dues</span>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0"
              onClick={() => setShowAddDue(true)}
            >
              <Plus className="w-3 h-3" />
            </Button>
          </div>
          <div className="text-right">
            <div className="font-semibold text-orange-600">
              ${totalUnpaidDues.toLocaleString()}
            </div>
            <div className="text-xs text-muted-foreground">
              {dues.filter(d => !d.isPaid).length} unpaid
            </div>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {dues.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <AlertCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No dues tracked yet</p>
            <p className="text-sm">Add a due to get started</p>
          </div>
        ) : (
          <div className="space-y-3">
            {dues.map((due) => {
              const attachments = getDueFilesForDue(due.id);
              return (
                <div 
                  key={due.id}
                  className={`p-3 rounded-lg border transition-all ${
                    due.isPaid 
                      ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800' 
                      : 'bg-orange-50 dark:bg-orange-950 border-orange-200 dark:border-orange-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium">{due.personName}</span>
                        {due.isPaid && (
                          <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            <Check className="w-3 h-3 mr-1" />
                            Paid
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <DollarSign className="w-3 h-3" />
                        <span className="font-medium">${due.amount.toLocaleString()}</span>
                        <span>•</span>
                        <span>{due.whatFor}</span>
                      </div>
                      {due.notes && (
                        <p className="text-sm text-muted-foreground">{due.notes}</p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(due.date), "MMM dd, yyyy")}
                        </div>
                        {due.dueDate && (
                          <div className="flex items-center gap-1">
                            <span>Due: {format(new Date(due.dueDate), "MMM dd, yyyy")}</span>
                          </div>
                        )}
                        {attachments.length > 0 && (
                          <div className="flex items-center gap-1">
                            <FileText className="w-3 h-3" />
                            {attachments.length} file{attachments.length !== 1 ? 's' : ''}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {!due.isPaid && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-green-600 hover:text-green-700"
                          onClick={() => handleMarkAsPaid(due.id)}
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700"
                        onClick={() => handleEditDue(due)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                        onClick={() => handleDeleteDue(due.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Add Due Dialog */}
        <Dialog open={showAddDue} onOpenChange={(open) => {
          setShowAddDue(open);
          if (!open) {
            setEditingDue(null);
            setNewDue({
              personName: "",
              amount: 0,
              whatFor: "",
              notes: "",
              date: format(new Date(), "yyyy-MM-dd"),
              isPaid: false,
              dueDate: ""
            });
          }
        }}>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add Due
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingDue ? "Edit Due" : "Add New Due"}</DialogTitle>
              <DialogDescription>
                {editingDue ? "Update the due information." : "Track money you owe to someone."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="person-name">Person Name *</Label>
                <Input 
                  id="person-name" 
                  placeholder="e.g., John Smith"
                  value={newDue.personName}
                  onChange={(e) => setNewDue(prev => ({ ...prev, personName: e.target.value }))}
                />
              </div>
              
              <div>
                <Label htmlFor="amount">Amount *</Label>
                <Input 
                  id="amount" 
                  placeholder="$0.00"
                  value={newDue.amount ? formatAmountDisplay(newDue.amount) : ""}
                  onChange={(e) => {
                    const numericValue = parseAmountInput(e.target.value);
                    setNewDue(prev => ({ ...prev, amount: numericValue }));
                  }}
                />
              </div>

              <div>
                <Label htmlFor="what-for">What For *</Label>
                <Input 
                  id="what-for" 
                  placeholder="e.g., Gas money, Dinner, Loan"
                  value={newDue.whatFor}
                  onChange={(e) => setNewDue(prev => ({ ...prev, whatFor: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea 
                  id="notes" 
                  placeholder="Additional details..."
                  value={newDue.notes}
                  onChange={(e) => setNewDue(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date">Date</Label>
                  <Popover open={showDatePicker} onOpenChange={setShowDatePicker}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        {newDue.date ? format(new Date(newDue.date), "MMM dd, yyyy") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={newDue.date ? new Date(newDue.date) : undefined}
                        onSelect={(date) => {
                          if (date) {
                            setNewDue(prev => ({ ...prev, date: format(date, "yyyy-MM-dd") }));
                            setShowDatePicker(false);
                          }
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div>
                  <Label htmlFor="due-date">Due Date (Optional)</Label>
                  <Popover open={showDueDatePicker} onOpenChange={setShowDueDatePicker}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        {newDue.dueDate ? format(new Date(newDue.dueDate), "MMM dd, yyyy") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={newDue.dueDate ? new Date(newDue.dueDate) : undefined}
                        onSelect={(date) => {
                          if (date) {
                            setNewDue(prev => ({ ...prev, dueDate: format(date, "yyyy-MM-dd") }));
                            setShowDueDatePicker(false);
                          }
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div>
                <Label>Upload Files (Optional)</Label>
                <div className="mt-2">
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => {
                      if (e.target.files) {
                        handleFileUpload(Array.from(e.target.files));
                      }
                    }}
                    className="hidden"
                    id="file-upload"
                  />
                  <label
                    htmlFor="file-upload"
                    className="flex items-center justify-center w-full p-4 border-2 border-dashed border-muted-foreground/25 rounded-lg cursor-pointer hover:border-muted-foreground/50 transition-colors"
                  >
                    <div className="text-center">
                      <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Click to upload files (PDF, PNG, JPG)
                      </p>
                    </div>
                  </label>
                </div>
                
                {selectedFiles.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          <span className="text-sm">{file.name}</span>
                          <span className="text-xs text-muted-foreground">
                            ({(file.size / 1024).toFixed(1)}KB)
                          </span>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0"
                          onClick={() => handleRemoveFile(index)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Button className="w-full" onClick={editingDue ? handleUpdateDue : handleAddDue}>
                {editingDue ? "Update Due" : "Add Due"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}